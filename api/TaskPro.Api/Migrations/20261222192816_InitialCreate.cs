using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TaskPro.Api.Migrations;

/// <inheritdoc />
public partial class _20261222192816_InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.EnsureSchema(
            name: "taskpro");

        migrationBuilder.CreateTable(
            name: "Boards",
            schema: "taskpro",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                Brief = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                Position = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Boards", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Labels",
            schema: "taskpro",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                Name = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                Color = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Labels", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Members",
            schema: "taskpro",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                Name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                Role = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                Hue = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Members", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Columns",
            schema: "taskpro",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                BoardId = table.Column<int>(type: "integer", nullable: false),
                Name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                Slug = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                Color = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                Position = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Columns", x => x.Id);
                table.ForeignKey(
                    name: "FK_Columns_Boards_BoardId",
                    column: x => x.BoardId,
                    principalSchema: "taskpro",
                    principalTable: "Boards",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Tasks",
            schema: "taskpro",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                BoardId = table.Column<int>(type: "integer", nullable: false),
                ColumnId = table.Column<int>(type: "integer", nullable: false),
                AssigneeId = table.Column<int>(type: "integer", nullable: true),
                Priority = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                Position = table.Column<int>(type: "integer", nullable: false),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Tasks", x => x.Id);
                table.ForeignKey(
                    name: "FK_Tasks_Boards_BoardId",
                    column: x => x.BoardId,
                    principalSchema: "taskpro",
                    principalTable: "Boards",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Tasks_Columns_ColumnId",
                    column: x => x.ColumnId,
                    principalSchema: "taskpro",
                    principalTable: "Columns",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Tasks_Members_AssigneeId",
                    column: x => x.AssigneeId,
                    principalSchema: "taskpro",
                    principalTable: "Members",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateTable(
            name: "TaskLabels",
            schema: "taskpro",
            columns: table => new
            {
                TaskId = table.Column<int>(type: "integer", nullable: false),
                LabelId = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_TaskLabels", x => new { x.TaskId, x.LabelId });
                table.ForeignKey(
                    name: "FK_TaskLabels_Labels_LabelId",
                    column: x => x.LabelId,
                    principalSchema: "taskpro",
                    principalTable: "Labels",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_TaskLabels_Tasks_TaskId",
                    column: x => x.TaskId,
                    principalSchema: "taskpro",
                    principalTable: "Tasks",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Columns_BoardId_Slug",
            schema: "taskpro",
            table: "Columns",
            columns: new[] { "BoardId", "Slug" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Labels_Name",
            schema: "taskpro",
            table: "Labels",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_TaskLabels_LabelId",
            schema: "taskpro",
            table: "TaskLabels",
            column: "LabelId");

        migrationBuilder.CreateIndex(
            name: "IX_Tasks_AssigneeId",
            schema: "taskpro",
            table: "Tasks",
            column: "AssigneeId");

        migrationBuilder.CreateIndex(
            name: "IX_Tasks_BoardId",
            schema: "taskpro",
            table: "Tasks",
            column: "BoardId");

        migrationBuilder.CreateIndex(
            name: "IX_Tasks_ColumnId_Position",
            schema: "taskpro",
            table: "Tasks",
            columns: new[] { "ColumnId", "Position" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "TaskLabels",
            schema: "taskpro");

        migrationBuilder.DropTable(
            name: "Labels",
            schema: "taskpro");

        migrationBuilder.DropTable(
            name: "Tasks",
            schema: "taskpro");

        migrationBuilder.DropTable(
            name: "Columns",
            schema: "taskpro");

        migrationBuilder.DropTable(
            name: "Members",
            schema: "taskpro");

        migrationBuilder.DropTable(
            name: "Boards",
            schema: "taskpro");
    }
}
