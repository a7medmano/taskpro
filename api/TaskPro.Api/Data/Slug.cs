using System.Text;

namespace TaskPro.Api.Data;

public static class Slug
{
    public static readonly string[] DefaultColors = ["#7c8cff", "#ff9a3c", "#2ed6a0", "#ff5c8a", "#38bdf8", "#a78bfa"];

    /// <summary>Column names the client knows by their slug, so a board made through the API still lines up with the board view.</summary>
    private static readonly Dictionary<string, string> Known = new(StringComparer.OrdinalIgnoreCase)
    {
        ["to do"] = "todo", ["todo"] = "todo", ["backlog"] = "todo",
        ["in progress"] = "progress", ["progress"] = "progress", ["doing"] = "progress",
        ["done"] = "done", ["completed"] = "done"
    };

    public static string From(string name)
    {
        if (Known.TryGetValue(name.Trim(), out var known)) return known;
        var sb = new StringBuilder();
        foreach (var ch in name.Trim().ToLowerInvariant())
        {
            if (char.IsLetterOrDigit(ch)) sb.Append(ch);
            else if (sb.Length > 0 && sb[^1] != '-') sb.Append('-');
        }
        var slug = sb.ToString().Trim('-');
        return slug.Length == 0 ? "column" : slug;
    }
}
