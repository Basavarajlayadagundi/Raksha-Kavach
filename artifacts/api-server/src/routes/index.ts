import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tasksRouter from "./tasks";
import sessionsRouter from "./sessions";
import incidentsRouter from "./incidents";
import scoreRouter from "./score";
import quizRouter from "./quiz";
import dashboardRouter from "./dashboard";
import workersRouter from "./workers";
import pushRouter from "./push";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tasksRouter);
router.use(sessionsRouter);
router.use(incidentsRouter);
router.use(scoreRouter);
router.use(quizRouter);
router.use(dashboardRouter);
router.use(workersRouter);
router.use(pushRouter);

export default router;
