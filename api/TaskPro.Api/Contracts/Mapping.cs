using TaskPro.Api.Models;

namespace TaskPro.Api.Contracts;

public static class Mapping
{
    public static MemberDto ToDto(this Member m) => new(m.Id, m.Name, m.Role, m.Hue);

    public static LabelDto ToDto(this Label l) => new(l.Id, l.Name, l.Color);

    public static BoardDto ToDto(this Board b, int taskCount) =>
        new(b.Id, b.Name, b.Brief, b.Position, b.Columns?.Count ?? 0, taskCount);

    public static ColumnDto ToDto(this BoardColumn c, int taskCount) =>
        new(c.Id, c.BoardId, c.Name, c.Slug, c.Color, c.Position, taskCount);

    public static TaskDto ToDto(this TaskItem t) => new(
        t.Id,
        t.Title,
        t.Description,
        t.BoardId,
        t.ColumnId,
        t.Column?.Slug ?? "",
        t.AssigneeId,
        t.Priority,
        t.Position,
        t.CreatedAt,
        t.UpdatedAt,
        t.TaskLabels
            .Where(x => x.Label is not null)
            .OrderBy(x => x.LabelId)
            .Select(x => x.Label!.ToDto())
            .ToArray());
}
