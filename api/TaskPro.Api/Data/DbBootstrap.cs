using Microsoft.EntityFrameworkCore;

namespace TaskPro.Api.Data;

public static class DbBootstrap
{
    /// <summary>Applies pending migrations and seeds the sample workspace when the database is empty.</summary>
    public static async Task RunAsync(IServiceProvider services, IConfiguration config, ILogger logger, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (config.GetValue("Database:MigrateOnStartup", true))
        {
            logger.LogInformation("Applying database migrations");
            await db.Database.ExecuteSqlRawAsync($"CREATE SCHEMA IF NOT EXISTS \"{AppDbContext.Schema}\"", ct);
            await db.Database.MigrateAsync(ct);
        }

        if (config.GetValue("Database:SeedOnStartup", true))
        {
            await DbSeeder.SeedAsync(db, ct);
            logger.LogInformation("Seed data is in place: {Boards} boards, {Tasks} tasks",
                await db.Boards.CountAsync(ct), await db.Tasks.CountAsync(ct));
        }
    }
}
