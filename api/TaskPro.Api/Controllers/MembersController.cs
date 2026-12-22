using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Contracts;
using TaskPro.Api.Data;

namespace TaskPro.Api.Controllers;

[ApiController]
[Route("api/members")]
[Produces("application/json")]
public class MembersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<MemberDto>>> List(CancellationToken ct) =>
        Ok(await db.Members.AsNoTracking().OrderBy(m => m.Id).Select(m => m.ToDto()).ToListAsync(ct));
}
