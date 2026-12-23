using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace TaskPro.Api.Security;

/// <summary>
/// Every change to the board needs the signed session token from POST /api/session. Reads stay open:
/// the board is a public demo and the data is meant to be seen.
/// </summary>
public sealed class RequireSessionFilter(AccountTokens tokens) : IAsyncActionFilter
{
    public const string Header = "X-TaskPro-Session";

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        // Signing in is how a caller gets the token, so the auth routes are never gated.
        if (context.HttpContext.Request.Path.StartsWithSegments("/api/auth"))
        {
            await next();
            return;
        }

        var method = context.HttpContext.Request.Method;
        var readOnly = HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method);

        if (!readOnly)
        {
            // Writes belong to a signed-in account. Reads stay open so the board is browsable.
            var header = context.HttpContext.Request.Headers.Authorization.ToString();
            var bearer = header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) ? header[7..].Trim() : null;
            if (tokens.Validate(bearer) is null)
            {
                context.Result = new ObjectResult(new ProblemDetails
                {
                    Title = "Sign in to change the board",
                    Detail = "Reading is open to everyone. Creating, moving or deleting needs an account: POST /api/auth/signin, then send the token as Authorization: Bearer <token>.",
                    Status = StatusCodes.Status401Unauthorized
                })
                { StatusCode = StatusCodes.Status401Unauthorized };
                return;
            }
        }

        await next();
    }
}
