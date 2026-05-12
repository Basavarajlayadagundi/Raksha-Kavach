import { Router, type IRouter } from "express";
import { db, safetyScoreTable } from "@workspace/db";
import { GetSafetyScoreResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/safety-score", async (req, res): Promise<void> => {
  const [score] = await db.select().from(safetyScoreTable).limit(1);
  if (!score) {
    res.json(GetSafetyScoreResponse.parse({
      score: 0,
      streak: 0,
      totalDays: 0,
      safeDays: 0,
      lastUpdated: new Date().toISOString(),
    }));
    return;
  }
  res.json(GetSafetyScoreResponse.parse({
    ...score,
    lastUpdated: score.lastUpdated.toISOString(),
  }));
});

export default router;
