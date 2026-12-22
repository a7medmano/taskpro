using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Contracts;
using TaskPro.Api.Data;
using TaskPro.Api.Models;

namespace TaskPro.Api.Controllers;

[ApiController]
[Route("api/labels")]
[Produces("application/json")]
public class LabelsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<LabelDto>>> List(CancellationToken ct) =>
        Ok(await db.Labels.AsNoTracking().OrderBy(l => l.Name).Select(l => l.ToDto()).ToListAsync(ct));

    [HttpPost]
    public async Task<ActionResult<LabelDto>> Create(LabelRequest req, CancellationToken ct)
    {
        var name = req.Name.Trim();
        if (await db.Labels.AnyAsync(l => l.Name.ToLower() == name.ToLower(), ct))
            return Problems.Conflict($"A label named '{name}' already exists.");
        var label = new Label { Name = name, Color = req.Color };
        db.Labels.Add(label);
        await db.SaveChangesAsync(ct);
        return Created($"/api/labels/{label.Id}", label.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<LabelDto>> Update(int id, LabelRequest req, CancellationToken ct)
    {
        var label = await db.Labels.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (label is null) return Problems.NotFound($"Label {id} does not exist.");
        var name = req.Name.Trim();
        if (await db.Labels.AnyAsync(l => l.Id != id && l.Name.ToLower() == name.ToLower(), ct))
            return Problems.Conflict($"A label named '{name}' already exists.");
        label.Name = name;
        label.Color = req.Color;
        await db.SaveChangesAsync(ct);
        return Ok(label.ToDto());
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var label = await db.Labels.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (label is null) return Problems.NotFound($"Label {id} does not exist.");
        db.Labels.Remove(label);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
