using Microsoft.AspNetCore.Mvc;

namespace TaskPro.Api.Contracts;

/// <summary>Small helpers so every controller answers with the same RFC 9457 problem shape.</summary>
public static class Problems
{
    public static ObjectResult NotFound(string detail) =>
        Build(StatusCodes.Status404NotFound, "Not found", detail);

    public static ObjectResult BadRequest(string detail) =>
        Build(StatusCodes.Status400BadRequest, "Invalid request", detail);

    public static ObjectResult Conflict(string detail) =>
        Build(StatusCodes.Status409Conflict, "Conflict", detail);

    private static ObjectResult Build(int status, string title, string detail) =>
        new(new ProblemDetails { Status = status, Title = title, Detail = detail }) { StatusCode = status };
}
