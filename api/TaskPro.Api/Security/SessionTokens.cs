using System.Security.Cryptography;
using System.Text;

namespace TaskPro.Api.Security;

/// <summary>
/// Issues and checks the short-lived token the board sends with every change. The board is a public
/// demo with no accounts, so this is not a login: it is a token the server signs, which a caller has
/// to ask for and cannot mint. Anonymous scripted writes stop working; the UI is unaffected.
/// </summary>
public sealed class SessionTokens(IConfiguration config)
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(12);

    private readonly byte[] _key = Encoding.UTF8.GetBytes(
        Environment.GetEnvironmentVariable("SESSION_KEY")
        ?? config["Session:Key"]
        // Local development only. Production must set SESSION_KEY.
        ?? "taskpro-local-development-session-key");

    public string Issue(out DateTimeOffset expiresAt)
    {
        expiresAt = DateTimeOffset.UtcNow.Add(Lifetime);
        var payload = $"board|{expiresAt.ToUnixTimeSeconds()}";
        var body = Base64Url(Encoding.UTF8.GetBytes(payload));
        return $"{body}.{Base64Url(Sign(body))}";
    }

    public bool Validate(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return false;
        var parts = token.Split('.');
        if (parts.Length != 2) return false;

        byte[] given;
        try { given = FromBase64Url(parts[1]); }
        catch (FormatException) { return false; }

        var expected = Sign(parts[0]);
        if (!CryptographicOperations.FixedTimeEquals(given, expected)) return false;

        string payload;
        try { payload = Encoding.UTF8.GetString(FromBase64Url(parts[0])); }
        catch (FormatException) { return false; }

        var fields = payload.Split('|');
        if (fields.Length != 2 || !long.TryParse(fields[1], out var unix)) return false;
        return DateTimeOffset.UtcNow.ToUnixTimeSeconds() < unix;
    }

    private byte[] Sign(string body) => HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(body));

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] FromBase64Url(string value)
    {
        var s = value.Replace('-', '+').Replace('_', '/');
        return Convert.FromBase64String(s.PadRight(s.Length + (4 - s.Length % 4) % 4, '='));
    }
}
