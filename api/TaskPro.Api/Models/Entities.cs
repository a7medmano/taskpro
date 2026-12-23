namespace TaskPro.Api.Models;

/// <summary>A person who can be assigned work.</summary>
public class Member
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Role { get; set; } = "";
    /// <summary>Hue used by the client for the avatar colour.</summary>
    public int Hue { get; set; }
    public ICollection<TaskItem> Tasks { get; set; } = new List<TaskItem>();
}

/// <summary>A board (a project) with its own columns and tasks.</summary>
public class Board
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Brief { get; set; } = "";
    public int Position { get; set; }
    public ICollection<BoardColumn> Columns { get; set; } = new List<BoardColumn>();
    public ICollection<TaskItem> Tasks { get; set; } = new List<TaskItem>();
}

/// <summary>A column inside one board. <see cref="Slug"/> is what the client reads as task status.</summary>
public class BoardColumn
{
    public int Id { get; set; }
    public int BoardId { get; set; }
    public Board? Board { get; set; }
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Color { get; set; } = "#7c8cff";
    public int Position { get; set; }
    public ICollection<TaskItem> Tasks { get; set; } = new List<TaskItem>();
}

public class TaskItem
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public int BoardId { get; set; }
    public Board? Board { get; set; }
    public int ColumnId { get; set; }
    public BoardColumn? Column { get; set; }
    public int? AssigneeId { get; set; }
    public Member? Assignee { get; set; }
    /// <summary>High, Medium or Low.</summary>
    public string Priority { get; set; } = "Medium";
    /// <summary>Order inside the column, zero based.</summary>
    public int Position { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public ICollection<TaskLabel> TaskLabels { get; set; } = new List<TaskLabel>();
}

public class Label
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Color { get; set; } = "#7c8cff";
    public ICollection<TaskLabel> TaskLabels { get; set; } = new List<TaskLabel>();
}

public class TaskLabel
{
    public int TaskId { get; set; }
    public TaskItem? Task { get; set; }
    public int LabelId { get; set; }
    public Label? Label { get; set; }
}

public static class Priorities
{
    public static readonly string[] All = ["High", "Medium", "Low"];
    public static string Normalize(string? value) =>
        All.FirstOrDefault(p => string.Equals(p, value?.Trim(), StringComparison.OrdinalIgnoreCase)) ?? "";
    public static bool IsValid(string? value) => Normalize(value).Length > 0;
}

/// <summary>A person who can sign in and change the board. The demo account is seeded, so a visitor
/// is one click from a working session while an anonymous caller stays read-only.</summary>
public class Account
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string Name { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
