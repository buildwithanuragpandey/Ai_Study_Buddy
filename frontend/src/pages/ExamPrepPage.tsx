import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, GraduationCap } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const ExamPrepPage: React.FC = () => {
  const qc = useQueryClient();
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("intermediate");
  const [marks, setMarks] = useState(10);
  const [exam, setExam] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<any>(null);

  const { data: history = [] } = useQuery<any[]>({
    queryKey: ["quiz-history"],
    queryFn: () => apiRequest("/quizzes/history"),
  });

  const genMutation = useMutation({
    mutationFn: () =>
      apiRequest("/quizzes/generate", {
        method: "POST",
        body: JSON.stringify({
          topic,
          difficulty,
          num_questions: 1,
          question_type: "written",
          marks_per_question: marks,
        }),
      }),
    onSuccess: (data) => {
      setExam(data);
      setAnswers({});
      setGraded(null);
    },
  });

  const gradeMutation = useMutation({
    mutationFn: () =>
      apiRequest("/quizzes/submit", {
        method: "POST",
        body: JSON.stringify({ quiz_id: exam.quiz_id, answers }),
      }),
    onSuccess: (data) => {
      setGraded(data);
      qc.invalidateQueries({ queryKey: ["quiz-history"] });
      qc.invalidateQueries({ queryKey: ["gamification-stats"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Exam Preparation & Rubric Grader</h1>
        <p className="text-sm text-slate-500">
          Practice written exam responses evaluated against explicit concept rubrics. Borderline answers are flagged for human review.
        </p>
      </div>

      <Card className="p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Exam Topic (e.g., Distributed Consensus)"
          className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="beginner">Beginner ({marks}m)</option>
          <option value="intermediate">Intermediate ({marks}m)</option>
          <option value="advanced">Advanced ({marks}m)</option>
        </select>
        <Button onClick={() => genMutation.mutate()} disabled={!topic.trim() || genMutation.isPending}>
          <GraduationCap className="h-4 w-4" /> {genMutation.isPending ? "Setting..." : "Start Exam"}
        </Button>
      </Card>

      {exam && (
        <Card className="p-6 space-y-4">
          {exam.questions.map((q: any) => (
            <div key={q.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">{q.prompt}</h2>
                <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold">
                  {q.max_marks} Marks
                </span>
              </div>
              <textarea
                rows={6}
                value={answers[q.id] || ""}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Write a structured answer covering definitions, mechanisms, and examples..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent p-3 text-sm"
              />
            </div>
          ))}
          <Button onClick={() => gradeMutation.mutate()} disabled={gradeMutation.isPending || !!graded}>
            {gradeMutation.isPending ? "Evaluating..." : "Submit for Rubric Grading"}
          </Button>

          {graded && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold text-base">
                  Result: {graded.score} / {graded.max_score} ({graded.percentage}%)
                </span>
                {graded.needs_human_review && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-200">
                    <AlertCircle className="h-3.5 w-3.5" /> Recommended for Human Review
                  </span>
                )}
              </div>
              {graded.feedback.map((f: any, i: number) => (
                <div key={i} className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <div>
                    <strong>Matched Concepts:</strong> {(f.matched_concepts || []).join(", ") || "None"}
                  </div>
                  <div>
                    <strong>Missing Concepts:</strong> {(f.missing_concepts || []).join(", ") || "None"}
                  </div>
                  <div>
                    <strong>Suggested Structure:</strong> {f.suggested_structure}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Card className="p-6">
        <h2 className="text-base font-semibold mb-3">Recent Exam & Quiz History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">No attempts recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {history.slice(0, 8).map((h) => (
              <div key={h.attempt_id} className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2 text-sm">
                <div>
                  <span className="font-medium">{h.topic}</span>
                  <span className="ml-2 text-xs text-slate-500 capitalize">({h.difficulty})</span>
                </div>
                <span className="font-semibold">
                  {h.score}/{h.max_score} ({h.percentage}%)
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

