import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, sessionsTable, tasksTable, safetyScoreTable } from "@workspace/db";
import {
  CreateSessionBody,
  UpdateGearCheckParams,
  UpdateGearCheckBody,
  UpdateGearCheckResponse,
  CompleteSessionParams,
  ListSessionsResponse,
  GetTodaySessionResponse,
  CompleteSessionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

function computeRiskScore(requiredGear: string[], checkedGear: string[]): number {
  if (requiredGear.length === 0) return 0;
  const unchecked = requiredGear.filter(g => !checkedGear.includes(g)).length;
  return Math.round((unchecked / requiredGear.length) * 100);
}

router.get("/sessions", async (req, res): Promise<void> => {
  const sessions = await db
    .select()
    .from(sessionsTable)
    .orderBy(desc(sessionsTable.id))
    .limit(30);
  res.json(ListSessionsResponse.parse(sessions.map(s => ({
    ...s,
    date: s.date,
    completedAt: s.completedAt?.toISOString() ?? null,
    checkedGear: s.checkedGear ?? [],
  }))));
});

router.post("/sessions", async (req, res): Promise<void> => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, parsed.data.taskId));
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const today = getTodayDate();

  // Deactivate any existing sessions for today
  await db
    .update(sessionsTable)
    .set({ status: "INCOMPLETE" })
    .where(eq(sessionsTable.date, today));

  const [session] = await db
    .insert(sessionsTable)
    .values({
      taskId: parsed.data.taskId,
      taskName: task.name,
      date: today,
      status: "ACTIVE",
      checkedGear: [],
      riskScore: 100,
    })
    .returning();

  res.status(201).json(GetTodaySessionResponse.parse({
    ...session,
    completedAt: session.completedAt?.toISOString() ?? null,
    checkedGear: session.checkedGear ?? [],
  }));
});

router.get("/sessions/today", async (req, res): Promise<void> => {
  const today = getTodayDate();
  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.date, today))
    .orderBy(desc(sessionsTable.id))
    .limit(1);

  if (!session) {
    res.status(404).json({ error: "No session for today" });
    return;
  }

  res.json(GetTodaySessionResponse.parse({
    ...session,
    completedAt: session.completedAt?.toISOString() ?? null,
    checkedGear: session.checkedGear ?? [],
  }));
});

router.post("/sessions/:sessionId/gear-checks", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.sessionId) ? req.params.sessionId[0] : req.params.sessionId;
  const params = UpdateGearCheckParams.safeParse({ sessionId: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateGearCheckBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, params.data.sessionId));

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, session.taskId));
  const requiredGear = task?.requiredGear ?? [];
  let checkedGear = session.checkedGear ?? [];

  if (body.data.checked) {
    if (!checkedGear.includes(body.data.gearItem)) {
      checkedGear = [...checkedGear, body.data.gearItem];
    }
  } else {
    checkedGear = checkedGear.filter(g => g !== body.data.gearItem);
  }

  const riskScore = computeRiskScore(requiredGear, checkedGear);

  await db
    .update(sessionsTable)
    .set({ checkedGear, riskScore })
    .where(eq(sessionsTable.id, params.data.sessionId));

  res.json(UpdateGearCheckResponse.parse({
    sessionId: params.data.sessionId,
    gearItem: body.data.gearItem,
    checked: body.data.checked,
  }));
});

router.post("/sessions/:sessionId/complete", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.sessionId) ? req.params.sessionId[0] : req.params.sessionId;
  const params = CompleteSessionParams.safeParse({ sessionId: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, params.data.sessionId));

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const [updated] = await db
    .update(sessionsTable)
    .set({ status: "COMPLETED", completedAt: new Date() })
    .where(eq(sessionsTable.id, params.data.sessionId))
    .returning();

  // Update safety score
  const [score] = await db.select().from(safetyScoreTable).limit(1);
  if (score) {
    const newStreak = score.streak + 1;
    const newSafeDays = score.safeDays + 1;
    const newTotalDays = score.totalDays + 1;
    const newScore = Math.min(100, score.score + 5);
    await db
      .update(safetyScoreTable)
      .set({ streak: newStreak, safeDays: newSafeDays, totalDays: newTotalDays, score: newScore, lastUpdated: new Date() })
      .where(eq(safetyScoreTable.id, score.id));
  }

  res.json(CompleteSessionResponse.parse({
    ...updated,
    completedAt: updated.completedAt?.toISOString() ?? null,
    checkedGear: updated.checkedGear ?? [],
  }));
});

export default router;
