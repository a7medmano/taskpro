using System.ComponentModel.DataAnnotations;

namespace TaskPro.Api.Contracts;

public record MemberDto(int Id, string Name, string Role, int Hue);

public record LabelDto(int Id, string Name, string Color);

public record BoardDto(int Id, string Name, string Brief, int Position, int ColumnCount, int TaskCount);

public record ColumnDto(int Id, int BoardId, string Name, string Slug, string Color, int Position, int TaskCount);

public record TaskDto(
    int Id,
    string Title,
    string? Description,
    int BoardId,
    int ColumnId,
    string ColumnSlug,
    int? AssigneeId,
    string Priority,
    int Position,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    LabelDto[] Labels);

public class CreateBoardRequest
{
    [Required, MaxLength(120)] public string Name { get; set; } = "";
    [MaxLength(400)] public string? Brief { get; set; }
    public int? Position { get; set; }
    /// <summary>Optional column names, created in order. Slugs are generated from the names.</summary>
    public string[]? Columns { get; set; }
}

public class UpdateBoardRequest
{
    [Required, MaxLength(120)] public string Name { get; set; } = "";
    [MaxLength(400)] public string? Brief { get; set; }
    public int? Position { get; set; }
}

public class CreateColumnRequest
{
    [Required, MaxLength(60)] public string Name { get; set; } = "";
    [MaxLength(30)] public string? Slug { get; set; }
    [MaxLength(20)] public string? Color { get; set; }
    public int? Position { get; set; }
}

public class UpdateColumnRequest
{
    [Required, MaxLength(60)] public string Name { get; set; } = "";
    [MaxLength(30)] public string? Slug { get; set; }
    [MaxLength(20)] public string? Color { get; set; }
    public int? Position { get; set; }
}

public class MoveColumnRequest
{
    [Range(0, int.MaxValue)] public int Position { get; set; }
}

public class CreateTaskRequest
{
    [Required, MaxLength(200)] public string Title { get; set; } = "";
    [MaxLength(2000)] public string? Description { get; set; }
    [Range(1, int.MaxValue)] public int BoardId { get; set; }
    [Range(1, int.MaxValue)] public int ColumnId { get; set; }
    public int? AssigneeId { get; set; }
    public string Priority { get; set; } = "Medium";
    public int[]? LabelIds { get; set; }
    public int? Position { get; set; }
}

public class UpdateTaskRequest
{
    [MaxLength(200)] public string? Title { get; set; }
    [MaxLength(2000)] public string? Description { get; set; }
    public int? BoardId { get; set; }
    public int? ColumnId { get; set; }
    public int? AssigneeId { get; set; }
    public string? Priority { get; set; }
    public int[]? LabelIds { get; set; }
}

public class MoveTaskRequest
{
    [Range(1, int.MaxValue)] public int ColumnId { get; set; }
    [Range(0, int.MaxValue)] public int Position { get; set; }
}

public class LabelRequest
{
    [Required, MaxLength(40)] public string Name { get; set; } = "";
    [MaxLength(20)] public string Color { get; set; } = "#7c8cff";
}
