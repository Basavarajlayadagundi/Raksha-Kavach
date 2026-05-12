import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, quizQuestionsTable } from "@workspace/db";
import {
  GetTodayQuizResponse,
  SubmitQuizAnswerBody,
  SubmitQuizAnswerResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

router.get("/quiz/today", async (req, res): Promise<void> => {
  const today = getTodayDate();
  const questions = await db
    .select()
    .from(quizQuestionsTable)
    .where(eq(quizQuestionsTable.quizDate, today));

  if (questions.length === 0) {
    res.json(GetTodayQuizResponse.parse({
      id: 0,
      date: today,
      questions: [],
    }));
    return;
  }

  res.json(GetTodayQuizResponse.parse({
    id: questions[0].id,
    date: today,
    questions: questions.map(q => ({
      id: q.id,
      question: q.question,
      options: q.options ?? [],
      correctIndex: q.correctIndex,
    })),
  }));
});

router.post("/quiz/answer", async (req, res): Promise<void> => {
  const parsed = SubmitQuizAnswerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [question] = await db
    .select()
    .from(quizQuestionsTable)
    .where(eq(quizQuestionsTable.id, parsed.data.questionId));

  if (!question) {
    res.status(404).json({ error: "Question not found" });
    return;
  }

  const correct = parsed.data.selectedIndex === question.correctIndex;

  res.json(SubmitQuizAnswerResponse.parse({
    correct,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
  }));
});

export default router;
