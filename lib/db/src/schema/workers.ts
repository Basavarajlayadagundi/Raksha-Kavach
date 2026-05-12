import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workersTable = pgTable("workers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  workerId: text("worker_id").notNull().unique(),
  role: text("role").notNull().default("Worker"),
  department: text("department").notNull().default("General"),
  phone: text("phone"),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
  safetyScore: integer("safety_score").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  totalDays: integer("total_days").notNull().default(0),
  safeDays: integer("safe_days").notNull().default(0),
  lastActive: timestamp("last_active"),
});

export const insertWorkerSchema = createInsertSchema(workersTable).omit({ id: true, joinedAt: true, lastActive: true });
export type InsertWorker = z.infer<typeof insertWorkerSchema>;
export type Worker = typeof workersTable.$inferSelect;
