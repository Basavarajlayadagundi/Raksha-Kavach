import { pgTable, serial, integer, text, date, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tasksTable } from "./tasks";

export const sessionStatusEnum = pgEnum("session_status", ["ACTIVE", "COMPLETED", "INCOMPLETE"]);

export const sessionsTable = pgTable("sessions", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id").notNull().references(() => tasksTable.id),
  taskName: text("task_name").notNull(),
  date: date("date").notNull(),
  status: sessionStatusEnum("status").notNull().default("ACTIVE"),
  checkedGear: text("checked_gear").array().notNull().default([]),
  riskScore: integer("risk_score").notNull().default(0),
  completedAt: timestamp("completed_at"),
});

export const insertSessionSchema = createInsertSchema(sessionsTable).omit({ id: true, completedAt: true });
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessionsTable.$inferSelect;
