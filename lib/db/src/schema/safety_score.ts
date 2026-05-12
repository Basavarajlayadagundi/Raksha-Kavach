import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const safetyScoreTable = pgTable("safety_score", {
  id: serial("id").primaryKey(),
  score: integer("score").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  totalDays: integer("total_days").notNull().default(0),
  safeDays: integer("safe_days").notNull().default(0),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const insertSafetyScoreSchema = createInsertSchema(safetyScoreTable).omit({ id: true });
export type InsertSafetyScore = z.infer<typeof insertSafetyScoreSchema>;
export type SafetyScore = typeof safetyScoreTable.$inferSelect;
