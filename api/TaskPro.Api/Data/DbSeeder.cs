using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Models;

namespace TaskPro.Api.Data;

/// <summary>
/// Sample workspace: six people, six labels, eight boards and their tasks.
/// Deterministic, so a fresh database always looks the same.
/// </summary>
public static class DbSeeder
{
    public const string DemoEmail = "demo@taskpro.dev";

    /// <summary>The account the sign-in screen offers, so a visitor is one click from a working session.</summary>
    private static async Task SeedDemoAccountAsync(AppDbContext db, CancellationToken ct)
    {
        var password = Environment.GetEnvironmentVariable("DEMO_PASSWORD") ?? "TaskPro123";
        var demo = await db.Accounts.FirstOrDefaultAsync(a => a.Email == DemoEmail, ct);
        if (demo is null)
        {
            db.Accounts.Add(new Account
            {
                Email = DemoEmail,
                Name = "Demo User",
                PasswordHash = Security.PasswordHasher.Hash(password)
            });
            await db.SaveChangesAsync(ct);
        }
        else if (!Security.PasswordHasher.Verify(password, demo.PasswordHash))
        {
            demo.PasswordHash = Security.PasswordHasher.Hash(password);
            await db.SaveChangesAsync(ct);
        }
    }

    private record BoardSeed(string Name, string Brief, string[] Titles);

    private static readonly (string Name, string Role, int Hue)[] People =
    [
        ("Maya Hassan", "Product designer", 268),
        ("Omar Khaled", "Frontend engineer", 232),
        ("Salma Farouk", "Backend engineer", 300),
        ("Youssef Amin", "QA engineer", 190),
        ("Nour El-Sayed", "Product manager", 330),
        ("Karim Adel", "DevOps engineer", 152)
    ];

    private static readonly (string Name, string Color)[] Labels =
    [
        ("Design", "#a78bfa"),
        ("Bug", "#ff5c8a"),
        ("Feature", "#7c8cff"),
        ("Research", "#38bdf8"),
        ("Review", "#ff9a3c"),
        ("Backend", "#2ed6a0")
    ];

    private static readonly BoardSeed[] Boards =
    [
        new("Onboarding flow", "Signup, email verification and the first-run checklist for a new workspace.", [
            "Wire the signup form to the API",
            "Add empty states to the activity feed",
            "Handle expired sessions without a reload",
            "Rework the onboarding checklist",
            "Add a loading state to the invite form",
            "Add a 404 page for unknown routes",
            "Fix the focus ring on icon buttons",
            "Debounce the search input",
            "Add a keyboard shortcut for a new task",
            "Trim whitespace in the title field",
            "Improve the error message on network loss",
            "Write acceptance criteria for invites",
            "Design the notification preferences screen"]),
        new("Billing dashboard", "Plans, invoices and usage for workspace admins.", [
            "Split the billing epic into tickets",
            "Update the pricing copy",
            "Fix the duplicate rows in the export",
            "Add an index on the created_at column",
            "Return 409 on duplicate emails",
            "Make the table header sticky",
            "Fix the overflow on long project names",
            "Verify the export matches the API",
            "Fix the timezone drift on due dates",
            "Add a confirm dialog before deleting a board",
            "Write the regression checklist for billing",
            "Add a usage chart to the plan page"]),
        new("Design system", "Shared components, tokens and the Figma library behind the product.", [
            "Redraw the empty state illustrations",
            "Define the spacing scale in Figma",
            "Audit contrast on the secondary buttons",
            "Add a dark theme to the component library",
            "Fix the icon stroke weights",
            "Tighten the type scale on headings",
            "Add error states to the form components",
            "Add skeleton loaders to the board",
            "Design the mobile filter sheet",
            "Fix the avatar initials for single names"]),
        new("Mobile app", "The iOS and Android app, in beta with the design partners.", [
            "Test the board on iOS 17",
            "Reproduce the crash on large boards",
            "Fix the avatar upload on Safari",
            "Add a badge for overdue tasks",
            "Fix the drag preview offset on Firefox",
            "Check the layout at 320px wide",
            "Support deep links to a single card",
            "Add RTL support to the task cards",
            "Fix the toast stacking order",
            "Test the offline banner behaviour"]),
        new("API v2", "Versioned endpoints, pagination and the deprecation path for v1.", [
            "Version the endpoints under /v2",
            "Add a health check endpoint",
            "Log the request id on every error",
            "Fix the N+1 query on the board",
            "Add a retry to the webhook sender",
            "Split the settings model into its own table",
            "Soft delete tasks instead of hard delete",
            "Cache the team list for five minutes",
            "Rate limit the login endpoint",
            "Validate the payload before insert",
            "Move the email job to the queue",
            "Plan the migration to the new API",
            "Document the release process"]),
        new("Analytics", "Charts for board throughput and cycle time.", [
            "Chart the weekly throughput",
            "Measure cycle time per column",
            "Add a date range picker to the report",
            "Cache the aggregate queries",
            "Add an index on the event timestamp",
            "Export the report as CSV",
            "Show the trend on the dashboard",
            "Add a filter for team members",
            "Fix the timezone drift on daily buckets"]),
        new("Notifications", "Email digests, in-app activity and per-project preferences.", [
            "Move the toast queue into a service",
            "Add a mark all read action",
            "Collapse long comments by default",
            "Add email digests for the week",
            "Send the digest at 9am in the user's timezone",
            "Add an unsubscribe link to the digest",
            "Add a badge for unread activity",
            "Test the digest on a Cairo account",
            "Queue the digest job behind the sender"]),
        new("Search", "Cross-project search over tasks, comments and people.", [
            "Interview three customers about search",
            "Add sorting to the project list",
            "Persist the board filters in the URL",
            "Fix the empty search results message",
            "Add search over comments",
            "Index the task titles",
            "Add a keyboard shortcut to open search",
            "Fix the double request on route change",
            "Highlight the matched term",
            "Limit the results to the current board"])
    ];

    private static readonly string[] Notes =
    [
        "Reported by support, reproduced on Safari 17.",
        "Design partner asked for this in the last review call.",
        "Needs a decision on the empty state copy before it ships.",
        "Blocked on the API change until the endpoint lands.",
        "Small enough to pick up between other work.",
        "Came out of the accessibility pass on the board.",
        "The current workaround is documented in the team notes.",
        "Worth splitting if it grows past a day of work."
    ];

    private static readonly (string Column, string Slug, string Color)[] Columns =
    [
        ("To Do", "todo", "#7c8cff"),
        ("In Progress", "progress", "#ff9a3c"),
        ("Done", "done", "#2ed6a0")
    ];

    public static async Task SeedAsync(AppDbContext db, CancellationToken ct = default)
    {
        await SeedDemoAccountAsync(db, ct);

        if (await db.Boards.AnyAsync(ct)) return;

        var members = People.Select(p => new Member { Name = p.Name, Role = p.Role, Hue = p.Hue }).ToList();
        db.Members.AddRange(members);

        var labels = Labels.Select(l => new Label { Name = l.Name, Color = l.Color }).ToList();
        db.Labels.AddRange(labels);
        await db.SaveChangesAsync(ct);

        var labelByName = labels.ToDictionary(l => l.Name, l => l.Id);
        var memberByName = members.ToDictionary(m => m.Name, m => m.Id);
        var now = DateTimeOffset.UtcNow;
        var taskNumber = 0;

        for (var b = 0; b < Boards.Length; b++)
        {
            var seed = Boards[b];
            var board = new Board { Name = seed.Name, Brief = seed.Brief, Position = b };
            db.Boards.Add(board);
            await db.SaveChangesAsync(ct);

            var columns = Columns.Select((c, i) => new BoardColumn
            {
                BoardId = board.Id,
                Name = c.Column,
                Slug = c.Slug,
                Color = c.Color,
                Position = i
            }).ToList();
            db.Columns.AddRange(columns);
            await db.SaveChangesAsync(ct);

            var positions = new int[columns.Count];
            for (var t = 0; t < seed.Titles.Length; t++)
            {
                var title = seed.Titles[t];
                var bucket = (t * 7 + b * 3) % 10;
                var columnIndex = bucket < 4 ? 0 : bucket < 7 ? 1 : 2;
                var owner = AssigneeFor(title, t + b);
                var created = now.AddDays(-((t * 3 + b * 5) % 60)).AddHours(-(t % 12));

                var task = new TaskItem
                {
                    Title = title,
                    Description = t % 4 == 1 ? Notes[(t + b) % Notes.Length] : null,
                    BoardId = board.Id,
                    ColumnId = columns[columnIndex].Id,
                    AssigneeId = memberByName[owner],
                    Priority = Priorities.All[(t + b) % 3],
                    Position = positions[columnIndex]++,
                    CreatedAt = created,
                    UpdatedAt = created.AddHours(t % 30)
                };
                db.Tasks.Add(task);
                await db.SaveChangesAsync(ct);

                foreach (var label in LabelsFor(title))
                    db.TaskLabels.Add(new TaskLabel { TaskId = task.Id, LabelId = labelByName[label] });

                taskNumber++;
            }
            await db.SaveChangesAsync(ct);
        }
    }

    private static readonly (string Pattern, string Owner)[] Rules =
    [
        ("design|figma|illustration|contrast|icon|type scale|spacing|theme|filter sheet|chart|illustrations", "Maya Hassan"),
        ("test|tests|regression|qa|reproduce|verify|accessibility|screen reader|320px|check the|confirm the", "Youssef Amin"),
        ("deploy|pipeline|docker|secret|build|backup|uptime|staging|environment|api key|release process|error tracking", "Karim Adel"),
        ("endpoint|query|index|column|cache|table|payload|webhook|rate limit|pagination|health check|soft delete|409|queue|job|n\\+1|export|timezone|log |digest|migration", "Salma Farouk"),
        ("sprint|epic|pricing|release notes|interview|triage|plan|acceptance criteria|changelog|scope|customers|copy", "Nour El-Sayed")
    ];

    private static string AssigneeFor(string title, int index)
    {
        foreach (var (pattern, owner) in Rules)
            if (System.Text.RegularExpressions.Regex.IsMatch(title, pattern, System.Text.RegularExpressions.RegexOptions.IgnoreCase))
                return owner;
        return new[] { "Omar Khaled", "Omar Khaled", "Maya Hassan", "Salma Farouk", "Omar Khaled", "Youssef Amin" }[index % 6];
    }

    private static string[] LabelsFor(string title)
    {
        var lower = title.ToLowerInvariant();
        if (lower.Contains("fix") || lower.Contains("crash") || lower.Contains("broken")) return ["Bug", "Review"];
        if (lower.Contains("design") || lower.Contains("figma") || lower.Contains("illustration") || lower.Contains("contrast") || lower.Contains("theme")) return ["Design"];
        if (lower.Contains("interview") || lower.Contains("audit") || lower.Contains("research")) return ["Research"];
        if (lower.Contains("test") || lower.Contains("verify") || lower.Contains("check")) return ["Review"];
        if (lower.Contains("endpoint") || lower.Contains("query") || lower.Contains("index") || lower.Contains("cache") || lower.Contains("queue")) return ["Backend", "Feature"];
        return ["Feature"];
    }
}
