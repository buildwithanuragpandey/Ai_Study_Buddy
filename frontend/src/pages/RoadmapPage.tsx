import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Map } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";
import { Markdown } from "@/components/ui/Markdown";

export const RoadmapPage: React.FC = () => {
  const qc = useQueryClient();
  const [topic, setTopic] = useState("");
  const [days, setDays] = useState(14);

  const { data: roadmaps = [] } = useQuery<any[]>({
    queryKey: ["roadmaps"],
    queryFn: () => apiRequest("/tutor/roadmaps"),
  });

  const genMutation = useMutation({
    mutationFn: () =>
      apiRequest("/tutor/roadmap", {
        method: "POST",
        body: JSON.stringify({ topic, days }),
      }),
    onSuccess: () => {
      setTopic("");
      qc.invalidateQueries({ queryKey: ["roadmaps"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Personalized Study Roadmap</h1>
        <p className="text-sm text-slate-500">Create structured day-by-day learning plans with milestones and exercises.</p>
      </div>

      <Card className="p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Skill or Subject (e.g., Python, Linear Algebra)"
          className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <input
          type="number"
          min={1}
          max={365}
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <Button onClick={() => genMutation.mutate()} disabled={!topic.trim() || genMutation.isPending}>
          <Map className="h-4 w-4" /> {genMutation.isPending ? "Planning..." : "Generate Plan"}
        </Button>
      </Card>

      <div className="space-y-4">
        {roadmaps.map((r) => (
          <Card key={r.id} className="p-6 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">{r.topic}</h2>
              <span className="text-xs font-medium text-brand-600">{r.duration_days} Days</span>
            </div>
            <Markdown content={r.plan_markdown} className="text-slate-700 dark:text-slate-300" />
          </Card>
        ))}
      </div>
    </div>
  );
};

