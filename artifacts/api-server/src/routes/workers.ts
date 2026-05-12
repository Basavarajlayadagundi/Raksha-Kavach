import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, workersTable, sessionsTable, incidentsTable } from "@workspace/db";
import {
  ListWorkersResponse,
  CreateWorkerBody,
  GetWorkerParams,
  UpdateWorkerParams,
  GetWorkerHistoryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatWorker(w: typeof workersTable.$inferSelect) {
  return {
    ...w,
    joinedAt: w.joinedAt.toISOString(),
    lastActive: w.lastActive?.toISOString() ?? null,
  };
}

router.get("/workers", async (req, res): Promise<void> => {
  const workers = await db.select().from(workersTable).orderBy(desc(workersTable.safetyScore));
  res.json(ListWorkersResponse.parse(workers.map(formatWorker)));
});

router.post("/workers", async (req, res): Promise<void> => {
  const parsed = CreateWorkerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const existing = await db
    .select()
    .from(workersTable)
    .where(eq(workersTable.workerId, parsed.data.workerId));
  if (existing.length > 0) {
    res.status(409).json({ error: "Worker ID already exists" });
    return;
  }
  const [worker] = await db.insert(workersTable).values(parsed.data).returning();
  res.status(201).json(formatWorker(worker));
});

router.get("/workers/:workerId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.workerId) ? req.params.workerId[0] : req.params.workerId;
  const params = GetWorkerParams.safeParse({ workerId: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [worker] = await db.select().from(workersTable).where(eq(workersTable.id, params.data.workerId));
  if (!worker) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }
  res.json(formatWorker(worker));
});

router.put("/workers/:workerId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.workerId) ? req.params.workerId[0] : req.params.workerId;
  const params = UpdateWorkerParams.safeParse({ workerId: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateWorkerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [worker] = await db
    .update(workersTable)
    .set({ ...parsed.data, lastActive: new Date() })
    .where(eq(workersTable.id, params.data.workerId))
    .returning();
  if (!worker) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }
  res.json(formatWorker(worker));
});

router.get("/workers/:workerId/history", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.workerId) ? req.params.workerId[0] : req.params.workerId;
  const params = GetWorkerHistoryParams.safeParse({ workerId: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [worker] = await db.select().from(workersTable).where(eq(workersTable.id, params.data.workerId));
  if (!worker) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }
  const recentSessions = await db
    .select()
    .from(sessionsTable)
    .orderBy(desc(sessionsTable.id))
    .limit(10);
  const recentIncidents = await db
    .select()
    .from(incidentsTable)
    .orderBy(desc(incidentsTable.reportedAt))
    .limit(5);
  res.json({
    worker: formatWorker(worker),
    recentSessions: recentSessions.map(s => ({
      ...s,
      completedAt: s.completedAt?.toISOString() ?? null,
      checkedGear: s.checkedGear ?? [],
    })),
    recentIncidents: recentIncidents.map(i => ({
      ...i,
      reportedAt: i.reportedAt.toISOString(),
    })),
  });
});

export default router;
