using System.Threading.RateLimiting;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TaskPro.Api.Data;
using TaskPro.Api.Security;

var builder = WebApplication.CreateBuilder(args);

// Render (and most PaaS hosts) set PORT and expect the app to listen on it.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port)) builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(ResolveConnectionString(builder.Configuration), npgsql =>
        // Keep the migration history next to the tables, never in public: this database may be shared.
        npgsql.MigrationsHistoryTable("__EFMigrationsHistory", AppDbContext.Schema)));

builder.Services.AddProblemDetails();

// The board is a public demo with no accounts, so changes are gated by a token the server signs:
// a caller has to ask for one, and cannot mint it. Reads stay open.
builder.Services.AddSingleton<SessionTokens>();
builder.Services.AddScoped<RequireSessionFilter>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    // Minting a session is the only step an anonymous caller gets for free, so it is the step that
    // is capped hardest.
    options.AddPolicy("session-mint", context => RateLimitPartition.GetFixedWindowLimiter(
        "session-mint", _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 6,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        }));
    options.AddPolicy("writes", context => RateLimitPartition.GetFixedWindowLimiter(
        "board-writes", _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 120,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        }));
});

builder.Services.AddControllers(options => options.Filters.AddService<RequireSessionFilter>()).AddJsonOptions(options =>
{
    options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.JsonSerializerOptions.DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.Never;
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? ["http://localhost:4200"];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

// The OpenAPI document lists every endpoint, schema and parameter, so production does
// not serve it: set ALLOW_SWAGGER=true (or run in Development) when you need it.
var serveSwagger = app.Environment.IsDevelopment()
    || string.Equals(Environment.GetEnvironmentVariable("ALLOW_SWAGGER"), "true", StringComparison.OrdinalIgnoreCase);
if (serveSwagger)
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "TaskPro API v1");
        options.DocumentTitle = "TaskPro API";
    });
}

app.UseCors();
app.UseRateLimiter();
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapControllers();

// Hands the board the token every change has to carry.
app.MapPost("/api/session", (HttpRequest req, SessionTokens tokens) =>
{
    // A caller has to present the board's own origin to get a session, so an empty request from a
    // script is refused outright. This is not authentication: it makes a change cost a deliberate
    // step, a rate-limited mint and a bounded number of writes. Real accounts are the next step.
    var origin = req.Headers.Origin.ToString();
    var appOrigins = (Environment.GetEnvironmentVariable("APP_ORIGINS")
                      ?? "https://taskpro-ng.vercel.app,http://localhost:4200")
        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    var fromApp = !string.IsNullOrEmpty(origin)
        && (appOrigins.Contains(origin, StringComparer.OrdinalIgnoreCase)
            || origins.Contains(origin, StringComparer.OrdinalIgnoreCase)
            || origin == $"{req.Scheme}://{req.Host}");
    if (!fromApp)
    {
        return Results.Problem(
            title: "A session is only issued to the board itself",
            detail: "Send the request from the board (its own Origin). A bare request gets no session.",
            statusCode: StatusCodes.Status403Forbidden);
    }

    var token = tokens.Issue(out var expiresAt, out var writes);
    return Results.Ok(new { token, expiresAt, writes });
}).RequireRateLimiting("session-mint");
app.MapGet("/health", async (AppDbContext db, CancellationToken ct) =>
{
    var reachable = await db.Database.CanConnectAsync(ct);
    return Results.Ok(new
    {
        status = reachable ? "ok" : "degraded",
        database = reachable ? "up" : "down",
        boards = reachable ? await db.Boards.CountAsync(ct) : 0,
        tasks = reachable ? await db.Tasks.CountAsync(ct) : 0
    });
});

await DbBootstrap.RunAsync(app.Services, app.Configuration, app.Logger);
app.Run();

static string ResolveConnectionString(IConfiguration config)
{
    // Render hands out a postgres:// URL; Npgsql wants key/value form.
    var url = Environment.GetEnvironmentVariable("DATABASE_URL");
    if (!string.IsNullOrWhiteSpace(url) && url.StartsWith("postgres", StringComparison.OrdinalIgnoreCase))
    {
        var uri = new Uri(url);
        var userInfo = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : "",
            SslMode = SslMode.Require,
            // Unqualified names resolve only inside TaskPro's own schema.
            SearchPath = AppDbContext.Schema
        };
        return builder.ConnectionString;
    }

    var connectionString = config.GetConnectionString("Default")
        ?? "Host=localhost;Port=5432;Database=taskpro;Username=postgres;Password=postgres";
    return new NpgsqlConnectionStringBuilder(connectionString) { SearchPath = AppDbContext.Schema }.ConnectionString;
}
