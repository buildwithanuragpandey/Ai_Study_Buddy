import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const QuizzesPage: React.FC = () => {
  const qc = useQueryClient();
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("intermediate");
  const [numQ, setNumQ] = useState(4);
  const [quiz, setQuiz] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);

  const genMutation = useMutation({
    mutationFn: () =>
      apiRequest("/quizzes/generate", {
        method: "POST",
        body: JSON.stringify({ topic, difficulty, num_questions: numQ, question_type: "mcq" }),
      }),
    onSuccess: (data) => {
      setQuiz(data);
      setAnswers({});
      setResult(null);
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiRequest("/quizzes/submit", {
        method: "POST",
        body: JSON.stringify({ quiz_id: quiz.quiz_id, answers }),
      }),
    onSuccess: (data) => {
      setResult(data);
      qc.invalidateQueries({ queryKey: ["gamification-stats"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Practice & Quizzes</h1>
        <p className="text-sm text-slate-500">
          Generate adaptive multiple-choice quizzes and earn idempotent XP upon completion.
        </p>
      </div>

      <Card className="p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (e.g., Linear Algebra, Photosynthesis)"
            className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <Button onClick={() => genMutation.mutate()} disabled={!topic.trim() || genMutation.isPending}>
            <HelpCircle className="h-4 w-4" /> {genMutation.isPending ? "Generating..." : `Generate (${numQ} Qs)`}
          </Button>
        </div>
        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
          <span>Questions: {numQ}</span>
          <input type="range" min={1} max={10} value={numQ} onChange={(e) => setNumQ(Number(e.target.value))} />
        </div>
      </Card>

      {quiz && (
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">{quiz.topic}</h2>
            <span className="text-xs uppercase font-semibold text-brand-600">{quiz.difficulty}</span>
          </div>

          {quiz.questions.map((q: any, idx: number) => (
            <div key={q.id} className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="text-sm font-semibold">
                Q{idx + 1}. {q.prompt}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options?.map((opt: string) => (
                  <label
                    key={opt}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm cursor-pointer transition ${
                      answers[q.id] === opt
                        ? "border-brand-600 bg-brand-50/70 dark:bg-brand-900/30"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === opt}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          <Button onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending || !!result}>
            {submitMutation.isPending ? "Grading..." : "Submit Quiz"}
          </Button>

          {result && (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
              <div className="text-base font-bold">
                Score: {result.score} / {result.max_score} ({result.percentage}%)
              </div>
              {result.feedback.map((f: any, i: number) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  {f.correct ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold">{f.prompt}</div>
                    {!f.correct && <div className="text-rose-600">Correct answer: {f.correct_answer}</div>}
                    {f.explanation && <div className="text-slate-500">{f.explanation}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

