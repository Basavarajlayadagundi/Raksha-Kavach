import { Router, type IRouter } from "express";
import { eq, gte, desc, count } from "drizzle-orm";
import { db, sessionsTable, incidentsTable, safetyScoreTable, tasksTable } from "@workspace/db";
import { GetDashboardResponse } from "@workspace/api-zod";

const router: IRouter = Router();

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

function getWeekAgoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().split("T")[0];
}

router.get("/dashboard", async (req, res): Promise<void> => {
  const today = getTodayDate();
  const weekAgo = getWeekAgoDate();

  const [score] = await db.select().from(safetyScoreTable).limit(1);

  const [todaySession] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.date, today))
    .orderBy(desc(sessionsTable.id))
    .limit(1);

  const allIncidents = await db.select({ id: incidentsTable.id }).from(incidentsTable);
  const totalIncidents = allIncidents.length;

  const weeklyIncidents = await db
    .select({ id: incidentsTable.id })
    .from(incidentsTable)
    .where(gte(incidentsTable.reportedAt, new Date(weekAgo)));

  // Compute gear compliance rate from recent sessions
  const recentSessions = await db
    .select()
    .from(sessionsTable)
    .orderBy(desc(sessionsTable.id))
    .limit(10);

  let gearComplianceRate = 100;
  if (recentSessions.length > 0) {
    const avgRisk = recentSessions.reduce((sum, s) => sum + s.riskScore, 0) / recentSessions.length;
    gearComplianceRate = Math.max(0, Math.round(100 - avgRisk));
  }

  res.json(GetDashboardResponse.parse({
    safetyScore: score?.score ?? 0,
    streak: score?.streak ?? 0,
    todayTask: todaySession?.taskName ?? null,
    totalIncidents,
    weeklyIncidents: weeklyIncidents.length,
    gearComplianceRate,
    todaySessionStatus: todaySession?.status ?? null,
  }));
});

export default router;
