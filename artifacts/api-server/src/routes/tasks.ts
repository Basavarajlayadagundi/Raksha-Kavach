import { Router, type IRouter } from "express";
import { db, tasksTable } from "@workspace/db";
import { ListTasksResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tasks", async (req, res): Promise<void> => {
  const tasks = await db.select().from(tasksTable).orderBy(tasksTable.id);
  res.json(ListTasksResponse.parse(tasks.map(t => ({
    ...t,
    requiredGear: t.requiredGear ?? [],
  }))));
});

export default router;
