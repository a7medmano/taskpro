using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Data;
using TaskPro.Api.Security;

namespace TaskPro.Api.Controllers;

public record SigninRequest(string? Email, string? Password);

[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public class AuthController(AppDbContext db, AccountTokens tokens) : ControllerBase
{
    private const int MaxFailedAttempts = 10;
    private static readonly Dictionary<string, (int Count, DateTimeOffset Window)> Failed = new(StringComparer.OrdinalIgnoreCase);
    private static readonly object Gate = new();

    /// <summary>Signs in with an email and password and returns a token the board sends with every change.</summary>
    [HttpPost("signin")]
    public async Task<IActionResult> Signin(SigninRequest body, CancellationToken ct)
    {
        var email = body.Email?.Trim().ToLowerInvariant() ?? "";
        var password = body.Password ?? "";
        if (email.Length == 0 || password.Length == 0)
            return Problem(title: "Email and password are required", statusCode: StatusCodes.Status400BadRequest);

        if (TooManyFailures(email))
            return Problem(title: "Too many attempts for this account", detail: "Wait a few minutes and try again.",
                statusCode: StatusCodes.Status429TooManyRequests);

        var account = await db.Accounts.AsNoTracking().FirstOrDefaultAsync(a => a.Email == email, ct);
        if (account is null || !PasswordHasher.Verify(password, account.PasswordHash))
        {
            RecordFailure(email);
            return Problem(title: "Incorrect email or password", statusCode: StatusCodes.Status401Unauthorized);
        }

        ClearFailures(email);
        var token = tokens.Issue(account.Id, out var expiresAt);
        return Ok(new
        {
            message = "success",
            token,
            expiresAt,
            user = new { id = account.Id, name = account.Name, email = account.Email }
        });
    }

    /// <summary>The account behind the token, so the board can greet the person who signed in.</summary>
    [HttpGet("me")]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var id = tokens.Validate(Bearer());
        if (id is null) return Unauthorized();
        var account = await db.Accounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id, ct);
        if (account is null) return Unauthorized();
        return Ok(new { id = account.Id, name = account.Name, email = account.Email });
    }

    private string? Bearer()
    {
        var header = Request.Headers.Authorization.ToString();
        return header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) ? header[7..].Trim() : null;
    }

    private static bool TooManyFailures(string email)
    {
        lock (Gate)
        {
            if (!Failed.TryGetValue(email, out var entry)) return false;
            if (entry.Window < DateTimeOffset.UtcNow) { Failed.Remove(email); return false; }
            return entry.Count >= MaxFailedAttempts;
        }
    }

    private static void RecordFailure(string email)
    {
        lock (Gate)
        {
            var now = DateTimeOffset.UtcNow;
            if (!Failed.TryGetValue(email, out var entry) || entry.Window < now)
                Failed[email] = (1, now.AddMinutes(15));
            else
                Failed[email] = (entry.Count + 1, entry.Window);
        }
    }

    private static void ClearFailures(string email)
    {
        lock (Gate) Failed.Remove(email);
    }
}
