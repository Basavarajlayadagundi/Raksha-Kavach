import { useState } from "react";
import { useGetTodayQuiz, useSubmitQuizAnswer, getGetTodayQuizQueryKey } from "@workspace/api-client-react";
import { CheckCircle2, XCircle, ChevronRight, Lightbulb, Trophy } from "lucide-react";

type AnswerState = { correct: boolean; correctIndex: number; explanation: string } | null;

export default function Quiz() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerState>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);

  const { data: quiz, isLoading } = useGetTodayQuiz({ query: { queryKey: getGetTodayQuizQueryKey() } });
  const submitAnswer = useSubmitQuizAnswer();

  const questions = quiz?.questions ?? [];
  const currentQuestion = questions[currentIndex];
  const currentAnswer = answers[currentQuestion?.id];
  const totalCorrect = Object.values(answers).filter(a => a?.correct).length;
  const isLastQuestion = currentIndex === questions.length - 1;
  const allDone = questions.length > 0 && Object.keys(answers).length === questions.length;

  function handleSelect(optionIndex: number) {
    if (currentAnswer || submitAnswer.isPending) return;
    setSelected(optionIndex);
    submitAnswer.mutate(
      { data: { questionId: currentQuestion.id, selectedIndex: optionIndex } },
      {
        onSuccess: (result) => {
          setAnswers(prev => ({ ...prev, [currentQuestion.id]: result }));
          setShowResult(true);
        },
      }
    );
  }

  function handleNext() {
    setSelected(null);
    setShowResult(false);
    if (!isLastQuestion) {
      setCurrentIndex(prev => prev + 1);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted animate-pulse w-48" />
        <div className="h-48 bg-muted animate-pulse" />
        {[...Array(4)].map((_, i) => <div key={i} className="h-14 bg-muted animate-pulse" />)}
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
        <Lightbulb className="w-16 h-16 text-muted-foreground" />
        <div>
          <h2 className="text-3xl font-display font-bold text-primary uppercase">No Quiz Today</h2>
          <p className="text-muted-foreground mt-2">Check back tomorrow for your daily safety quiz.</p>
        </div>
      </div>
    );
  }

  if (allDone) {
    const percentage = Math.round((totalCorrect / questions.length) * 100);
    const passed = percentage >= 60;
    return (
      <div className="space-y-6" data-testid="quiz-results">
        <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Quiz Complete</h2>
        <div className={`border-4 p-8 text-center ${passed ? "bg-green-900/30 border-green-600" : "bg-red-900/30 border-red-600"}`}>
          <Trophy className={`w-16 h-16 mx-auto mb-4 ${passed ? "text-primary" : "text-destructive"}`} />
          <div className={`text-8xl font-display font-bold leading-none mb-2 ${passed ? "text-primary" : "text-destructive"}`} data-testid="text-quiz-score">
            {percentage}%
          </div>
          <div className="font-display text-2xl font-bold uppercase text-foreground">{totalCorrect} / {questions.length} Correct</div>
          <div className={`text-sm font-mono mt-4 ${passed ? "text-green-400" : "text-destructive"}`}>
            {passed ? "Well done! You have strong safety knowledge." : "Study the explanations below and try again tomorrow."}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-display font-bold text-xl text-foreground uppercase">Review</h3>
          {questions.map((q, idx) => {
            const ans = answers[q.id];
            return (
              <div key={q.id} className={`bg-card border-2 p-4 space-y-2 ${ans?.correct ? "border-green-600" : "border-destructive"}`}>
                <div className="flex items-start gap-2">
                  {ans?.correct ? <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />}
                  <span className="text-sm font-mono font-bold text-foreground">Q{idx + 1}: {q.question}</span>
                </div>
                <div className="text-xs font-mono text-muted-foreground pl-7">
                  Correct: <span className={ans?.correct ? "text-green-400" : "text-destructive"}>{q.options[q.correctIndex]}</span>
                </div>
                {ans?.explanation && (
                  <div className="text-xs font-mono text-muted-foreground pl-7 border-l-2 border-border ml-7">{ans.explanation}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="quiz-page">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Safety Quiz</h2>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Daily knowledge check</p>
        </div>
        <div className="text-xs font-mono text-muted-foreground bg-card border-2 border-border px-3 py-2">
          Q <span className="text-primary font-bold">{currentIndex + 1}</span> / {questions.length}
        </div>
      </div>

      {/* Progress */}
      <div className="h-2 bg-secondary">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${((currentIndex + (currentAnswer ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question */}
      <div className="bg-card border-2 border-border p-5">
        <div className="flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <p className="font-mono text-sm font-bold text-foreground leading-relaxed" data-testid="text-question">
            {currentQuestion?.question}
          </p>
        </div>
      </div>

      {/* Options */}
      <div className="space-y-2">
        {currentQuestion?.options.map((option, idx) => {
          const isSelected = selected === idx;
          const isCorrect = currentAnswer?.correctIndex === idx;
          const isWrong = isSelected && !currentAnswer?.correct;

          let cls = "bg-card border-border text-foreground hover:border-primary/50";
          if (currentAnswer) {
            if (isCorrect) cls = "bg-green-900/40 border-green-600 text-green-400";
            else if (isWrong) cls = "bg-red-900/30 border-red-600 text-red-400";
            else cls = "bg-card border-border text-muted-foreground";
          }

          return (
            <button
              key={idx}
              data-testid={`button-option-${idx}`}
              onClick={() => handleSelect(idx)}
              disabled={!!currentAnswer || submitAnswer.isPending}
              className={`w-full text-left border-2 p-4 flex items-center gap-4 transition-all disabled:cursor-default ${cls}`}
            >
              <div className={`w-8 h-8 border-2 flex items-center justify-center font-display font-bold text-sm flex-shrink-0 ${
                currentAnswer
                  ? isCorrect ? "border-green-600 bg-green-600 text-black" : isWrong ? "border-red-600 bg-red-600 text-white" : "border-border"
                  : "border-border"
              }`}>
                {["A","B","C","D"][idx]}
              </div>
              <span className="font-mono text-sm">{option}</span>
              {currentAnswer && isCorrect && <CheckCircle2 className="w-5 h-5 text-green-400 ml-auto flex-shrink-0" />}
              {currentAnswer && isWrong && <XCircle className="w-5 h-5 text-destructive ml-auto flex-shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Result + Explanation */}
      {showResult && currentAnswer && (
        <div className={`border-2 p-4 space-y-2 ${currentAnswer.correct ? "bg-green-900/20 border-green-600" : "bg-red-900/20 border-destructive"}`}>
          <div className={`flex items-center gap-2 font-display font-bold text-lg uppercase ${currentAnswer.correct ? "text-green-400" : "text-destructive"}`}>
            {currentAnswer.correct ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            {currentAnswer.correct ? "Correct!" : "Incorrect"}
          </div>
          <p className="text-sm font-mono text-muted-foreground">{currentAnswer.explanation}</p>
        </div>
      )}

      {currentAnswer && (
        <button
          data-testid="button-next-question"
          onClick={handleNext}
          className="w-full bg-primary text-black py-4 font-display font-bold text-xl uppercase flex items-center justify-center gap-2 hover:bg-accent transition-colors"
        >
          {isLastQuestion ? "See Results" : "Next Question"}
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
