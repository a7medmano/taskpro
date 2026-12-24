using System.Threading.RateLimiting;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TaskPro.Api.Data;
using TaskPro.Api.Infrastructure;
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
builder.Services.AddSingleton<AccountTokens>();
builder.Services.AddScoped<RequireSessionFilter>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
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

// First: every request gets an id, and every answer says what it was.
app.UseRequestId();

// Response headers every browser should see on every answer. These APIs return JSON, so the content
// policy can be strict; Swagger UI is exempt because it needs its own scripts.
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["X-Content-Type-Options"] = "nosniff";
    h["Referrer-Policy"] = "no-referrer";
    h["X-Frame-Options"] = "DENY";
    h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
    if (!ctx.Request.Path.StartsWithSegments("/swagger"))
        h["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
    await next();
});


// HEAD behaves like GET, and a control character in the path or query is a 400, not a crash.
app.UseRequestGuards();
app.UseRouting();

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
