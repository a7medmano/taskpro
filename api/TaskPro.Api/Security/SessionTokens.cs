using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;

namespace TaskPro.Api.Security;

/// <summary>
/// The board is a public demo with no accounts, so a session is not a login. What this does is make
/// an anonymous write cost something: a token has to be minted (rate limited), it is bound to a
/// server-side record that is created once and never reused, and that record allows a small number
/// of changes before it dies. Blind scripted deletion is therefore bounded rather than free.
/// Real accounts would be the actual answer; this is the honest ceiling without them.
/// </summary>
public sealed class SessionTokens(IConfiguration config)
{
    public const int WritesPerSession = 25;
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(2);

    private sealed class Session
    {
        public required DateTimeOffset ExpiresAt { get; init; }
        public int WritesLeft { get; set; }
    }

    private readonly ConcurrentDictionary<string, Session> _sessions = new(StringComparer.Ordinal);

    private readonly byte[] _key = Encoding.UTF8.GetBytes(
        Environment.GetEnvironmentVariable("SESSION_KEY")
        ?? config["Session:Key"]
        // Local development only. Production must set SESSION_KEY.
        ?? "taskpro-local-development-session-key");

    public string Issue(out DateTimeOffset expiresAt, out int writes)
    {
        Sweep();
        var nonce = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
        expiresAt = DateTimeOffset.UtcNow.Add(Lifetime);
        writes = WritesPerSession;
        _sessions[nonce] = new Session { ExpiresAt = expiresAt, WritesLeft = writes };

        var body = Base64Url(Encoding.UTF8.GetBytes($"board|{nonce}|{expiresAt.ToUnixTimeSeconds()}"));
        return $"{body}.{Base64Url(Sign(body))}";
    }

    /// <summary>Checks the signature, the expiry and the server-side record, then spends one write.</summary>
    public bool TrySpendWrite(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return false;
        var parts = token.Split('.');
        if (parts.Length != 2) return false;

        byte[] given;
        try { given = FromBase64Url(parts[1]); }
        catch (FormatException) { return false; }
        if (!CryptographicOperations.FixedTimeEquals(given, Sign(parts[0]))) return false;

        string payload;
        try { payload = Encoding.UTF8.GetString(FromBase64Url(parts[0])); }
        catch (FormatException) { return false; }

        var fields = payload.Split('|');
        if (fields.Length != 3 || !long.TryParse(fields[2], out var unix)) return false;
        if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() >= unix) return false;
        if (!_sessions.TryGetValue(fields[1], out var session)) return false;
        if (session.ExpiresAt <= DateTimeOffset.UtcNow) return false;

        lock (session)
        {
            if (session.WritesLeft <= 0) return false;
            session.WritesLeft--;
            return true;
        }
    }

    private void Sweep()
    {
        var now = DateTimeOffset.UtcNow;
        foreach (var (nonce, session) in _sessions)
            if (session.ExpiresAt <= now) _sessions.TryRemove(nonce, out _);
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
