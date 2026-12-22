using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Contracts;
using TaskPro.Api.Data;
using TaskPro.Api.Models;

namespace TaskPro.Api.Controllers;

[ApiController]
[Route("api/tasks")]
[Produces("application/json")]
public class TasksController(AppDbContext db) : ControllerBase
{
    private IQueryable<TaskItem> Query() => db.Tasks
        .Include(t => t.Column)
        .Include(t => t.TaskLabels).ThenInclude(x => x.Label);

    /// <summary>Tasks, optionally filtered by board, column, assignee, priority, label or a text search.</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TaskDto>>> List(
        [FromQuery] int? boardId,
        [FromQuery] int? columnId,
        [FromQuery] int? assigneeId,
        [FromQuery] string? priority,
        [FromQuery] string? label,
        [FromQuery] string? q,
        CancellationToken ct)
    {
        var query = db.Tasks.AsNoTracking()
            .Include(t => t.Column)
            .Include(t => t.TaskLabels).ThenInclude(x => x.Label)
            .AsQueryable();

        if (boardId is { } b) query = query.Where(t => t.BoardId == b);
        if (columnId is { } c) query = query.Where(t => t.ColumnId == c);
        if (assigneeId is { } a) query = query.Where(t => t.AssigneeId == a);
        if (!string.IsNullOrWhiteSpace(priority))
        {
            var p = Priorities.Normalize(priority);
            if (p.Length == 0) return Problems.BadRequest($"Priority must be one of {string.Join(", ", Priorities.All)}.");
            query = query.Where(t => t.Priority == p);
        }
        if (!string.IsNullOrWhiteSpace(label))
            query = query.Where(t => t.TaskLabels.Any(x => x.Label!.Name.ToLower() == label.ToLower()));
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(t => t.Title.ToLower().Contains(term));
        }

        var tasks = await query
            .OrderBy(t => t.BoardId).ThenBy(t => t.ColumnId).ThenBy(t => t.Position).ThenBy(t => t.Id)
            .ToListAsync(ct);
        return Ok(tasks.Select(t => t.ToDto()));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TaskDto>> Get(int id, CancellationToken ct)
    {
        var task = await Query().AsNoTracking().FirstOrDefaultAsync(t => t.Id == id, ct);
        return task is null ? Problems.NotFound($"Task {id} does not exist.") : Ok(task.ToDto());
    }

    [HttpPost]
    public async Task<ActionResult<TaskDto>> Create(CreateTaskRequest req, CancellationToken ct)
    {
        var title = req.Title?.Trim() ?? "";
        if (title.Length == 0) return Problems.BadRequest("Title is required.");
        var priority = Priorities.Normalize(req.Priority);
        if (priority.Length == 0) return Problems.BadRequest($"Priority must be one of {string.Join(", ", Priorities.All)}.");

        var column = await db.Columns.FirstOrDefaultAsync(c => c.Id == req.ColumnId, ct);
        if (column is null) return Problems.NotFound($"Column {req.ColumnId} does not exist.");
        if (column.BoardId != req.BoardId)
            return Problems.BadRequest($"Column {req.ColumnId} belongs to board {column.BoardId}, not board {req.BoardId}.");
        if (req.AssigneeId is { } assigneeId && !await db.Members.AnyAsync(m => m.Id == assigneeId, ct))
            return Problems.BadRequest($"Member {assigneeId} does not exist.");

        var labels = await ResolveLabels(req.LabelIds, ct);
        if (labels.Error is not null) return labels.Error;

        var siblings = await db.Tasks.Where(t => t.ColumnId == column.Id).OrderBy(t => t.Position).ToListAsync(ct);
        var now = DateTimeOffset.UtcNow;
        var task = new TaskItem
        {
            Title = title,
            Description = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim(),
            BoardId = column.BoardId,
            ColumnId = column.Id,
            AssigneeId = req.AssigneeId,
            Priority = priority,
            CreatedAt = now,
            UpdatedAt = now
        };
        siblings.Insert(Math.Clamp(req.Position ?? siblings.Count, 0, siblings.Count), task);
        for (var i = 0; i < siblings.Count; i++) siblings[i].Position = i;
        db.Tasks.Add(task);
        foreach (var label in labels.Value) task.TaskLabels.Add(new TaskLabel { Task = task, LabelId = label.Id });
        await db.SaveChangesAsync(ct);

        var created = await Query().AsNoTracking().FirstAsync(t => t.Id == task.Id, ct);
        return CreatedAtAction(nameof(Get), new { id = task.Id }, created.ToDto());
    }

    /// <summary>Full update. Fields left null keep their current value.</summary>
    [HttpPut("{id:int}")]
    public Task<ActionResult<TaskDto>> Update(int id, UpdateTaskRequest req, CancellationToken ct) => Apply(id, req, ct);

    /// <summary>Partial update: send only the fields that change.</summary>
    [HttpPatch("{id:int}")]
    public Task<ActionResult<TaskDto>> Patch(int id, UpdateTaskRequest req, CancellationToken ct) => Apply(id, req, ct);

    private async Task<ActionResult<TaskDto>> Apply(int id, UpdateTaskRequest req, CancellationToken ct)
    {
        var task = await Query().FirstOrDefaultAsync(t => t.Id == id, ct);
        if (task is null) return Problems.NotFound($"Task {id} does not exist.");

        if (req.Title is not null)
        {
            var title = req.Title.Trim();
            if (title.Length == 0) return Problems.BadRequest("Title cannot be empty.");
            task.Title = title;
        }
        if (req.Description is not null) task.Description = req.Description.Trim().Length == 0 ? null : req.Description.Trim();
        if (req.Priority is not null)
        {
            var priority = Priorities.Normalize(req.Priority);
            if (priority.Length == 0) return Problems.BadRequest($"Priority must be one of {string.Join(", ", Priorities.All)}.");
            task.Priority = priority;
        }
        if (req.AssigneeId is { } assigneeId)
        {
            if (assigneeId == 0) task.AssigneeId = null;
            else if (!await db.Members.AnyAsync(m => m.Id == assigneeId, ct)) return Problems.BadRequest($"Member {assigneeId} does not exist.");
            else task.AssigneeId = assigneeId;
        }
        if (req.LabelIds is not null)
        {
            var labels = await ResolveLabels(req.LabelIds, ct);
            if (labels.Error is not null) return labels.Error;
            task.TaskLabels.Clear();
            foreach (var label in labels.Value) task.TaskLabels.Add(new TaskLabel { TaskId = task.Id, LabelId = label.Id });
        }
        if (req.ColumnId is { } columnId && columnId != task.ColumnId)
        {
            var column = await db.Columns.FirstOrDefaultAsync(c => c.Id == columnId, ct);
            if (column is null) return Problems.NotFound($"Column {columnId} does not exist.");
            if (column.BoardId != task.BoardId) return Problems.BadRequest($"Column {columnId} belongs to another board.");
            await MoveToColumn(task, column, int.MaxValue, ct);
        }
        else if (req.BoardId is { } boardId && boardId != task.BoardId)
        {
            return Problems.BadRequest("Move a task with POST /api/tasks/{id}/move, or send a columnId from the target board.");
        }

        task.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        var updated = await Query().AsNoTracking().FirstAsync(t => t.Id == id, ct);
        return Ok(updated.ToDto());
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var task = await db.Tasks.FirstOrDefaultAsync(t => t.Id == id, ct);
        if (task is null) return Problems.NotFound($"Task {id} does not exist.");
        var columnId = task.ColumnId;
        db.Tasks.Remove(task);
        await db.SaveChangesAsync(ct);
        await Reindex(columnId, ct);
        return NoContent();
    }

    /// <summary>Moves a task to another column, or to another position inside its own column.</summary>
    [HttpPost("{id:int}/move")]
    public async Task<ActionResult<TaskDto>> Move(int id, MoveTaskRequest req, CancellationToken ct)
    {
        var task = await Query().FirstOrDefaultAsync(t => t.Id == id, ct);
        if (task is null) return Problems.NotFound($"Task {id} does not exist.");
        var column = await db.Columns.FirstOrDefaultAsync(c => c.Id == req.ColumnId, ct);
        if (column is null) return Problems.NotFound($"Column {req.ColumnId} does not exist.");
        if (column.BoardId != task.BoardId)
            return Problems.BadRequest($"Column {req.ColumnId} belongs to board {column.BoardId}, not board {task.BoardId}.");

        var from = task.ColumnId;
        await MoveToColumn(task, column, req.Position, ct);
        task.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        if (from != column.Id) await Reindex(from, ct);

        var moved = await Query().AsNoTracking().FirstAsync(t => t.Id == id, ct);
        return Ok(moved.ToDto());
    }

    private async Task MoveToColumn(TaskItem task, BoardColumn column, int position, CancellationToken ct)
    {
        var target = await db.Tasks
            .Where(t => t.ColumnId == column.Id && t.Id != task.Id)
            .OrderBy(t => t.Position).ThenBy(t => t.Id)
            .ToListAsync(ct);
        task.ColumnId = column.Id;
        target.Insert(Math.Clamp(position, 0, target.Count), task);
        for (var i = 0; i < target.Count; i++) target[i].Position = i;
    }

    private async Task Reindex(int columnId, CancellationToken ct)
    {
        var rows = await db.Tasks.Where(t => t.ColumnId == columnId).OrderBy(t => t.Position).ThenBy(t => t.Id).ToListAsync(ct);
        var changed = false;
        for (var i = 0; i < rows.Count; i++)
        {
            if (rows[i].Position == i) continue;
            rows[i].Position = i;
            changed = true;
        }
        if (changed) await db.SaveChangesAsync(ct);
    }

    private async Task<(List<Label> Value, ObjectResult? Error)> ResolveLabels(int[]? ids, CancellationToken ct)
    {
        if (ids is null || ids.Length == 0) return ([], null);
        var distinct = ids.Distinct().ToArray();
        var labels = await db.Labels.Where(l => distinct.Contains(l.Id)).ToListAsync(ct);
        if (labels.Count != distinct.Length)
        {
            var missing = distinct.Except(labels.Select(l => l.Id));
            return ([], Problems.BadRequest($"Unknown label ids: {string.Join(", ", missing)}."));
        }
        return (labels, null);
    }
}
