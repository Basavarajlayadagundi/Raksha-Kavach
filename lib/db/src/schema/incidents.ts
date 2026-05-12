import { pgTable, serial, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const incidentSeverityEnum = pgEnum("incident_severity", ["LOW", "MEDIUM", "HIGH"]);

export const incidentsTable = pgTable("incidents", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  severity: incidentSeverityEnum("severity").notNull(),
  location: text("location").notNull(),
  taskName: text("task_name").notNull(),
  reportedAt: timestamp("reported_at").notNull().defaultNow(),
});

export const insertIncidentSchema = createInsertSchema(incidentsTable).omit({ id: true, reportedAt: true });
export type InsertIncident = z.infer<typeof insertIncidentSchema>;
export type Incident = typeof incidentsTable.$inferSelect;
