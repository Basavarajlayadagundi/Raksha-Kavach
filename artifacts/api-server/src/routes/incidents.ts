import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, incidentsTable } from "@workspace/db";
import {
  ListIncidentsResponse,
  ReportIncidentBody,
} from "@workspace/api-zod";
import { sendHighIncidentAlert } from "./push";

const router: IRouter = Router();

router.get("/incidents", async (req, res): Promise<void> => {
  const incidents = await db
    .select()
    .from(incidentsTable)
    .orderBy(desc(incidentsTable.reportedAt));
  res.json(ListIncidentsResponse.parse(incidents.map(i => ({
    ...i,
    reportedAt: i.reportedAt.toISOString(),
  }))));
});

router.post("/incidents", async (req, res): Promise<void> => {
  const parsed = ReportIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [incident] = await db
    .insert(incidentsTable)
    .values(parsed.data)
    .returning();

  if (incident.severity === "HIGH") {
    sendHighIncidentAlert({
      title: "⚠️ HIGH Severity Incident — Raksha-Kavach",
      body: `${incident.location}: ${incident.description.slice(0, 100)}`,
      location: incident.location,
      tag: `rk-incident-${incident.id}`,
    }).catch(() => {});
  }

  res.status(201).json({
    ...incident,
    reportedAt: incident.reportedAt.toISOString(),
  });
});

export default router;
