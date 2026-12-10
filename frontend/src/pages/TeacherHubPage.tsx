import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const TeacherHubPage: React.FC = () => {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

  const { data: classes = [] } = useQuery<any[]>({
    queryKey: ["teacher-classes"],
    queryFn: () => apiRequest("/teacher/classes"),
  });

  const { data: analytics } = useQuery({
    queryKey: ["class-analytics", selectedClassId],
    queryFn: () => apiRequest(`/teacher/classes/${selectedClassId}/analytics`),
    enabled: !!selectedClassId,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest("/teacher/classes", {
        method: "POST",
        body: JSON.stringify({ name, subject }),
      }),
    onSuccess: () => {
      setName("");
      setSubject("");
      qc.invalidateQueries({ queryKey: ["teacher-classes"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Teacher & Institutional Hub</h1>
        <p className="text-sm text-slate-500">
          Create classes, share join codes, and monitor aggregated class mastery without exposing private student records.
        </p>
      </div>

      <Card className="p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Class Name (e.g., CS 101)"
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (e.g., Computer Science)"
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <Button onClick={() => createMutation.mutate()} disabled={!name.trim() || !subject.trim()}>
          <Users className="h-4 w-4" /> Create Class
        </Button>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Your Classes</h2>
          {classes.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedClassId(c.id)}
              className={`cursor-pointer rounded-xl border p-3 text-sm flex items-center justify-between ${
                selectedClassId === c.id ? "border-brand-600 bg-brand-50/40 dark:bg-brand-900/20" : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div>
                <div className="font-semibold">{c.name}</div>
                <div className="text-xs text-slate-500">{c.subject} · {c.student_count} students</div>
              </div>
              <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-mono">
                {c.join_code}
              </span>
            </div>
          ))}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Aggregated Class Topic Mastery</h2>
          {analytics ? (
            analytics.topic_aggregates?.length ? (
              <div className="space-y-2">
                {analytics.topic_aggregates.map((t: any) => (
                  <div key={t.topic} className="flex items-center justify-between text-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2">
                    <span>{t.topic}</span>
                    <span className="font-semibold">{t.avg_mastery}% avg ({t.learners_count} learners)</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No topic mastery data recorded by enrolled students yet.</p>
            )
          ) : (
            <p className="text-xs text-slate-500">Select a class on the left to view aggregated analytics.</p>
          )}
        </Card>
      </div>
    </div>
  );
};

