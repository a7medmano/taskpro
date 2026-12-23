using System.Security.Cryptography;
using System.Text;

namespace TaskPro.Api.Security;

/// <summary>A signed token that names the account it was issued to. Writes need one.</summary>
public sealed class AccountTokens(IConfiguration config)
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(12);

    private readonly byte[] _key = Encoding.UTF8.GetBytes(
        Environment.GetEnvironmentVariable("SESSION_KEY")
        ?? config["Session:Key"]
        ?? "taskpro-local-development-session-key");

    public string Issue(int accountId, out DateTimeOffset expiresAt)
    {
        expiresAt = DateTimeOffset.UtcNow.Add(Lifetime);
        var body = Base64Url(Encoding.UTF8.GetBytes($"account|{accountId}|{expiresAt.ToUnixTimeSeconds()}"));
        return $"{body}.{Base64Url(Sign(body))}";
    }

    public int? Validate(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;
        var parts = token.Split('.');
        if (parts.Length != 2) return null;

        byte[] given;
        try { given = FromBase64Url(parts[1]); } catch (FormatException) { return null; }
        if (!CryptographicOperations.FixedTimeEquals(given, Sign(parts[0]))) return null;

        string payload;
        try { payload = Encoding.UTF8.GetString(FromBase64Url(parts[0])); } catch (FormatException) { return null; }

        var fields = payload.Split('|');
        if (fields.Length != 3 || !int.TryParse(fields[1], out var accountId)) return null;
        if (!long.TryParse(fields[2], out var unix)) return null;
        if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() >= unix) return null;
        return accountId;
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
