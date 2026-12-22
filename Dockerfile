# TaskPro: the Angular app and the API in one image.
# The API serves the built app from wwwroot, so one service hosts both.

# 1. Build the Angular app
FROM node:22-alpine AS web
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json tsconfig.json tsconfig.app.json tsconfig.spec.json proxy.conf.json ./
COPY public ./public
COPY src ./src
RUN npx ng build --base-href ./

# 2. Publish the API with the app inside it
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS api
WORKDIR /src
COPY api/TaskPro.Api/TaskPro.Api.csproj api/TaskPro.Api/
RUN dotnet restore api/TaskPro.Api/TaskPro.Api.csproj
COPY api/TaskPro.Api/ api/TaskPro.Api/
COPY --from=web /src/dist/taskpro/browser/ api/TaskPro.Api/wwwroot/
RUN dotnet publish api/TaskPro.Api/TaskPro.Api.csproj -c Release -o /out

# 3. Runtime
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
COPY --from=api /out .
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
ENTRYPOINT ["dotnet", "TaskPro.Api.dll"]
