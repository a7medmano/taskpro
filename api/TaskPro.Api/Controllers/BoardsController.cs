using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Contracts;
using TaskPro.Api.Data;
using TaskPro.Api.Models;

namespace TaskPro.Api.Controllers;

[ApiController]
[Route("api/boards")]
[Produces("application/json")]
public class BoardsController(AppDbContext db) : ControllerBase
{
    /// <summary>Every board with its column count and task count.</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<BoardDto>>> List(CancellationToken ct)
    {
        var boards = await db.Boards
            .AsNoTracking()
            .Include(b => b.Columns)
            .OrderBy(b => b.Position).ThenBy(b => b.Id)
            .ToListAsync(ct);
        var counts = await db.Tasks.AsNoTracking()
            .GroupBy(t => t.BoardId)
            .Select(g => new { BoardId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.BoardId, x => x.Count, ct);
        return Ok(boards.Select(b => b.ToDto(counts.GetValueOrDefault(b.Id))));
    }

    /// <summary>One board, including its columns in order.</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<BoardDto>> Get(int id, CancellationToken ct)
    {
        var board = await db.Boards.AsNoTracking().Include(b => b.Columns).FirstOrDefaultAsync(b => b.Id == id, ct);
        if (board is null) return Problems.NotFound($"Board {id} does not exist.");
        var count = await db.Tasks.CountAsync(t => t.BoardId == id, ct);
        return Ok(board.ToDto(count));
    }

    /// <summary>The columns of one board, in display order.</summary>
    [HttpGet("{id:int}/columns")]
    public async Task<ActionResult<IEnumerable<ColumnDto>>> Columns(int id, CancellationToken ct)
    {
        if (!await db.Boards.AnyAsync(b => b.Id == id, ct)) return Problems.NotFound($"Board {id} does not exist.");
        var columns = await db.Columns.AsNoTracking()
            .Where(c => c.BoardId == id)
            .OrderBy(c => c.Position).ThenBy(c => c.Id)
            .ToListAsync(ct);
        var counts = await db.Tasks.AsNoTracking()
            .Where(t => t.BoardId == id)
            .GroupBy(t => t.ColumnId)
            .Select(g => new { ColumnId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.ColumnId, x => x.Count, ct);
        return Ok(columns.Select(c => c.ToDto(counts.GetValueOrDefault(c.Id))));
    }

    /// <summary>Creates a board. Pass column names to get a ready To Do / In Progress / Done setup.</summary>
    [HttpPost]
    public async Task<ActionResult<BoardDto>> Create(CreateBoardRequest req, CancellationToken ct)
    {
        var next = req.Position ?? (await db.Boards.MaxAsync(b => (int?)b.Position, ct) ?? -1) + 1;
        var board = new Board { Name = req.Name.Trim(), Brief = req.Brief?.Trim() ?? "", Position = next };
        db.Boards.Add(board);
        await db.SaveChangesAsync(ct);

        var names = req.Columns is { Length: > 0 } ? req.Columns : ["To Do", "In Progress", "Done"];
        for (var i = 0; i < names.Length; i++)
        {
            db.Columns.Add(new BoardColumn
            {
                BoardId = board.Id,
                Name = names[i].Trim(),
                Slug = Slug.From(names[i]),
                Color = Slug.DefaultColors[i % Slug.DefaultColors.Length],
                Position = i
            });
        }
        await db.SaveChangesAsync(ct);
        await db.Entry(board).Collection(b => b.Columns).LoadAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = board.Id }, board.ToDto(0));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<BoardDto>> Update(int id, UpdateBoardRequest req, CancellationToken ct)
    {
        var board = await db.Boards.Include(b => b.Columns).FirstOrDefaultAsync(b => b.Id == id, ct);
        if (board is null) return Problems.NotFound($"Board {id} does not exist.");
        board.Name = req.Name.Trim();
        board.Brief = req.Brief?.Trim() ?? "";
        if (req.Position is { } p) board.Position = p;
        await db.SaveChangesAsync(ct);
        var count = await db.Tasks.CountAsync(t => t.BoardId == id, ct);
        return Ok(board.ToDto(count));
    }

    /// <summary>Deletes a board and, with it, its columns and tasks.</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var board = await db.Boards.FirstOrDefaultAsync(b => b.Id == id, ct);
        if (board is null) return Problems.NotFound($"Board {id} does not exist.");
        db.Boards.Remove(board);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

}
