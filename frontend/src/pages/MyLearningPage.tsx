import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Compass, GitBranch, Sliders } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const MyLearningPage: React.FC = () => {
  const qc = useQueryClient();
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [accuracy, setAccuracy] = useState(75);
  const [confidence, setConfidence] = useState(70);

  const { data: profile } = useQuery({
    queryKey: ["adaptive-profile"],
    queryFn: () => apiRequest("/adaptive/profile"),
  });

  const { data: kg } = useQuery({
    queryKey: ["knowledge-graph"],
    queryFn: () => apiRequest("/adaptive/knowledge-graph"),
  });

  const { data: recs } = useQuery({
    queryKey: ["adaptive-recommendations"],
    queryFn: () => apiRequest("/adaptive/recommendations"),
  });

  const recordMutation = useMutation({
    mutationFn: () =>
      apiRequest("/adaptive/mastery", {
        method: "POST",
        body: JSON.stringify({
          topic_id: selectedTopicId,
          accuracy_pct: accuracy,
          confidence_rating: confidence,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["adaptive-profile"] });
      qc.invalidateQueries({ queryKey: ["knowledge-graph"] });
      qc.invalidateQueries({ queryKey: ["adaptive-recommendations"] });
    },
  });

  const nodes = kg?.nodes || [];
  const edges = kg?.edges || [];
  const nodeMap = Object.fromEntries(nodes.map((n: any) => [n.id, n]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Learning & Knowledge Graph</h1>
        <p className="text-sm text-slate-500">
          Explainable mastery estimation, confidence calibration, and prerequisite gap detection.
        </p>
      </div>

      {/* Diagnostic & Calibration Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sliders className="h-4 w-4 text-brand-500" /> Log Practice / Self-Assessment
          </div>
          <select
            value={selectedTopicId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="">Select a topic...</option>
            {nodes.map((n: any) => (
              <option key={n.id} value={n.id}>
                {n.subject_name}: {n.name}
              </option>
            ))}
          </select>
          <div>
            <label className="text-xs text-slate-500">Assessment Score: {accuracy}%</label>
            <input
              type="range"
              min={0}
              max={100}
              value={accuracy}
              onChange={(e) => setAccuracy(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">Self-Reported Confidence: {confidence}%</label>
            <input
              type="range"
              min={0}
              max={100}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <Button
            onClick={() => recordMutation.mutate()}
            disabled={!selectedTopicId || recordMutation.isPending}
            className="w-full"
          >
            {recordMutation.isPending ? "Updating..." : "Update Mastery & Schedule"}
          </Button>
        </Card>

        <Card className="p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Compass className="h-4 w-4 text-brand-500" /> Personalized Recommendations
          </div>
          {recs?.recommendations?.length ? (
            <div className="space-y-2.5">
              {recs.recommendations.map((r: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-semibold">{r.topic_name}</div>
                    <p className="text-xs text-slate-500 mt-0.5">{r.reason}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-brand-50 dark:bg-brand-900/40 px-2.5 py-1 text-xs font-medium text-brand-700 dark:text-brand-200 capitalize">
                    {r.recommended_difficulty}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Log a topic score to generate prerequisite-aware recommendations.</p>
          )}
        </Card>
      </div>

      {/* Confidence vs Mastery Table */}
      <Card className="p-6">
        <h2 className="text-base font-semibold mb-4">Topic Mastery vs. Confidence Calibration</h2>
        {profile?.topic_masteries?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Topic</th>
                  <th className="py-2 pr-4">Mastery</th>
                  <th className="py-2 pr-4">Confidence</th>
                  <th className="py-2 pr-4">Calibration</th>
                  <th className="py-2 pr-4">Difficulty</th>
                  <th className="py-2">Next Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {profile.topic_masteries.map((m: any) => (
                  <tr key={m.topic_id}>
                    <td className="py-2.5 pr-4 font-medium">{m.topic_name}</td>
                    <td className="py-2.5 pr-4">{Math.round(m.mastery_score)}%</td>
                    <td className="py-2.5 pr-4">{Math.round(m.confidence_rating)}%</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          m.calibration === "calibrated"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        }`}
                      >
                        {m.calibration === "calibrated" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {m.calibration}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 capitalize">{m.recommended_difficulty}</td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {m.interval_days}d ({m.next_review_at ? m.next_review_at.slice(0, 10) : "Now"})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No topic mastery records yet.</p>
        )}
      </Card>

      {/* Interactive Knowledge Graph Map */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-brand-500" />
            <h2 className="text-base font-semibold">Interactive Prerequisite Knowledge Graph</h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Mastered (≥75%)</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> In Progress</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" /> Needs Focus</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {nodes.map((n: any) => {
            const prereqs = edges
              .filter((e: any) => e.target === n.id)
              .map((e: any) => nodeMap[e.source]?.name)
              .filter(Boolean);
            const badgeColor =
              n.status === "mastered"
                ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30"
                : n.status === "in_progress"
                ? "border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/30"
                : "border-slate-200 dark:border-slate-800";
            return (
              <div key={n.id} className={`rounded-xl border p-3.5 ${badgeColor}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500">{n.subject_name}</span>
                  <span className="text-xs font-bold">{Math.round(n.mastery_score)}%</span>
                </div>
                <div className="text-sm font-semibold mt-0.5">{n.name}</div>
                {prereqs.length > 0 && (
                  <div className="mt-2 text-[11px] text-slate-500">
                    Prerequisites: {prereqs.join(", ")}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

