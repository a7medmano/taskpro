using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Contracts;
using TaskPro.Api.Data;
using TaskPro.Api.Models;

namespace TaskPro.Api.Controllers;

[ApiController]
[Route("api/columns")]
[Produces("application/json")]
public class ColumnsController(AppDbContext db) : ControllerBase
{
    /// <summary>Every column in the workspace, grouped by board and in display order.</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ColumnDto>>> List(CancellationToken ct)
    {
        var columns = await db.Columns.AsNoTracking()
            .OrderBy(c => c.BoardId).ThenBy(c => c.Position).ThenBy(c => c.Id)
            .ToListAsync(ct);
        var counts = await db.Tasks.AsNoTracking()
            .GroupBy(t => t.ColumnId)
            .Select(g => new { ColumnId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.ColumnId, x => x.Count, ct);
        return Ok(columns.Select(c => c.ToDto(counts.GetValueOrDefault(c.Id))));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ColumnDto>> Get(int id, CancellationToken ct)
    {
        var column = await db.Columns.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id, ct);
        if (column is null) return Problems.NotFound($"Column {id} does not exist.");
        var count = await db.Tasks.CountAsync(t => t.ColumnId == id, ct);
        return Ok(column.ToDto(count));
    }

    /// <summary>Adds a column to a board. The slug is generated from the name when it is not supplied.</summary>
    [HttpPost("/api/boards/{boardId:int}/columns")]
    public async Task<ActionResult<ColumnDto>> Create(int boardId, CreateColumnRequest req, CancellationToken ct)
    {
        if (!await db.Boards.AnyAsync(b => b.Id == boardId, ct)) return Problems.NotFound($"Board {boardId} does not exist.");
        var slug = string.IsNullOrWhiteSpace(req.Slug) ? Slug.From(req.Name) : Slug.From(req.Slug);
        if (await db.Columns.AnyAsync(c => c.BoardId == boardId && c.Slug == slug, ct))
            return Problems.Conflict($"Board {boardId} already has a column with slug '{slug}'.");

        var next = req.Position ?? (await db.Columns.Where(c => c.BoardId == boardId).MaxAsync(c => (int?)c.Position, ct) ?? -1) + 1;
        var column = new BoardColumn
        {
            BoardId = boardId,
            Name = req.Name.Trim(),
            Slug = slug,
            Color = string.IsNullOrWhiteSpace(req.Color) ? Slug.DefaultColors[next % Slug.DefaultColors.Length] : req.Color,
            Position = next
        };
        db.Columns.Add(column);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = column.Id }, column.ToDto(0));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ColumnDto>> Update(int id, UpdateColumnRequest req, CancellationToken ct)
    {
        var column = await db.Columns.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (column is null) return Problems.NotFound($"Column {id} does not exist.");

        if (!string.IsNullOrWhiteSpace(req.Slug))
        {
            var slug = Slug.From(req.Slug);
            if (await db.Columns.AnyAsync(c => c.BoardId == column.BoardId && c.Slug == slug && c.Id != id, ct))
                return Problems.Conflict($"Board {column.BoardId} already has a column with slug '{slug}'.");
            column.Slug = slug;
        }
        column.Name = req.Name.Trim();
        if (!string.IsNullOrWhiteSpace(req.Color)) column.Color = req.Color;
        if (req.Position is { } p) column.Position = p;
        await db.SaveChangesAsync(ct);
        var count = await db.Tasks.CountAsync(t => t.ColumnId == id, ct);
        return Ok(column.ToDto(count));
    }

    /// <summary>Moves a column to another position inside its board and renumbers the rest.</summary>
    [HttpPost("{id:int}/move")]
    public async Task<ActionResult<IEnumerable<ColumnDto>>> Move(int id, MoveColumnRequest req, CancellationToken ct)
    {
        var column = await db.Columns.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (column is null) return Problems.NotFound($"Column {id} does not exist.");
        var siblings = await db.Columns.Where(c => c.BoardId == column.BoardId && c.Id != id)
            .OrderBy(c => c.Position).ThenBy(c => c.Id).ToListAsync(ct);
        siblings.Insert(Math.Clamp(req.Position, 0, siblings.Count), column);
        for (var i = 0; i < siblings.Count; i++) siblings[i].Position = i;
        await db.SaveChangesAsync(ct);
        var counts = await db.Tasks.Where(t => t.BoardId == column.BoardId)
            .GroupBy(t => t.ColumnId).Select(g => new { ColumnId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.ColumnId, x => x.Count, ct);
        return Ok(siblings.Select(c => c.ToDto(counts.GetValueOrDefault(c.Id))));
    }

    /// <summary>Deletes a column and every task inside it.</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var column = await db.Columns.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (column is null) return Problems.NotFound($"Column {id} does not exist.");
        if (await db.Columns.CountAsync(c => c.BoardId == column.BoardId, ct) <= 1)
            return Problems.Conflict("A board needs at least one column.");
        db.Columns.Remove(column);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
