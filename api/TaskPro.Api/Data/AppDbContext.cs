using Microsoft.EntityFrameworkCore;
using TaskPro.Api.Models;

namespace TaskPro.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Member> Members => Set<Member>();
    public DbSet<Board> Boards => Set<Board>();
    public DbSet<BoardColumn> Columns => Set<BoardColumn>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<Label> Labels => Set<Label>();
    public DbSet<TaskLabel> TaskLabels => Set<TaskLabel>();
    public DbSet<Account> Accounts => Set<Account>();

    /// <summary>Everything this app owns lives in its own schema, so it can share a database safely.</summary>
    public const string Schema = "taskpro";

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.HasDefaultSchema(Schema);
        b.Entity<Account>(e =>
        {
            e.Property(x => x.Email).IsRequired().HasMaxLength(200);
            e.Property(x => x.Name).IsRequired().HasMaxLength(80);
            e.Property(x => x.PasswordHash).IsRequired().HasMaxLength(200);
            e.HasIndex(x => x.Email).IsUnique();
        });

        b.Entity<Member>(e =>
        {
            e.Property(x => x.Name).IsRequired().HasMaxLength(80);
            e.Property(x => x.Role).IsRequired().HasMaxLength(80);
        });

        b.Entity<Board>(e =>
        {
            e.Property(x => x.Name).IsRequired().HasMaxLength(120);
            e.Property(x => x.Brief).IsRequired().HasMaxLength(400);
            e.HasMany(x => x.Columns).WithOne(c => c.Board!).HasForeignKey(c => c.BoardId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Tasks).WithOne(t => t.Board!).HasForeignKey(t => t.BoardId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<BoardColumn>(e =>
        {
            e.Property(x => x.Name).IsRequired().HasMaxLength(60);
            e.Property(x => x.Slug).IsRequired().HasMaxLength(30);
            e.Property(x => x.Color).IsRequired().HasMaxLength(20);
            e.HasIndex(x => new { x.BoardId, x.Slug }).IsUnique();
        });

        b.Entity<TaskItem>(e =>
        {
            e.Property(x => x.Title).IsRequired().HasMaxLength(200);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Property(x => x.Priority).IsRequired().HasMaxLength(10);
            e.HasOne(x => x.Column).WithMany(c => c.Tasks).HasForeignKey(x => x.ColumnId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Assignee).WithMany(m => m.Tasks).HasForeignKey(x => x.AssigneeId).OnDelete(DeleteBehavior.SetNull);
            e.HasIndex(x => new { x.ColumnId, x.Position });
            e.HasIndex(x => x.BoardId);
        });

        b.Entity<Label>(e =>
        {
            e.Property(x => x.Name).IsRequired().HasMaxLength(40);
            e.Property(x => x.Color).IsRequired().HasMaxLength(20);
            e.HasIndex(x => x.Name).IsUnique();
        });

        b.Entity<TaskLabel>(e =>
        {
            e.HasKey(x => new { x.TaskId, x.LabelId });
            e.HasOne(x => x.Task).WithMany(t => t.TaskLabels).HasForeignKey(x => x.TaskId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Label).WithMany(l => l.TaskLabels).HasForeignKey(x => x.LabelId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
