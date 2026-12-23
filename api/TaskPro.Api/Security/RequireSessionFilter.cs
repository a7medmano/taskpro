using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace TaskPro.Api.Security;

/// <summary>
/// Every change to the board needs the signed session token from POST /api/session. Reads stay open:
/// the board is a public demo and the data is meant to be seen.
/// </summary>
public sealed class RequireSessionFilter(SessionTokens tokens) : IAsyncActionFilter
{
    public const string Header = "X-TaskPro-Session";

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var method = context.HttpContext.Request.Method;
        var readOnly = HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method);

        if (!readOnly)
        {
            var token = context.HttpContext.Request.Headers[Header].ToString();
            if (!tokens.TrySpendWrite(token))
            {
                context.Result = new ObjectResult(new ProblemDetails
                {
                    Title = "A session token is required",
                    Detail = "Load the board first: it collects a session token from POST /api/session and sends it in the X-TaskPro-Session header. Each session allows a limited number of changes.",
                    Status = StatusCodes.Status401Unauthorized
                })
                { StatusCode = StatusCodes.Status401Unauthorized };
                return;
            }
        }

        await next();
    }
}
