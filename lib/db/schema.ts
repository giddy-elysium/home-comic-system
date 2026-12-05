import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const issueStatuses = sqliteTable(
  "issue_statuses",
  {
    seriesId: text("series_id").notNull(),
    issueNumber: integer("issue_number").notNull(),
    status: text("status", { enum: ["owned", "wanted"] }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (table) => [primaryKey({ columns: [table.seriesId, table.issueNumber] })]
);
