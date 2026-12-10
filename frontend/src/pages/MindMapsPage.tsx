import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Network } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const MindMapsPage: React.FC = () => {
  const [topic, setTopic] = useState("");
  const [data, setData] = useState<any>(null);

  const genMutation = useMutation({
    mutationFn: () =>
      apiRequest("/tutor/mindmap", {
        method: "POST",
        body: JSON.stringify({ topic }),
      }),
    onSuccess: (res) => setData(res),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Mind Map Generator</h1>
        <p className="text-sm text-slate-500">
          Visualize concept hierarchies and relationships, with exportable Graphviz DOT source.
        </p>
      </div>

      <Card className="p-5 flex flex-col sm:flex-row gap-3">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter a complex topic (e.g., Photosynthesis, Transformers)"
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <Button onClick={() => genMutation.mutate()} disabled={!topic.trim() || genMutation.isPending}>
          <Network className="h-4 w-4" /> {genMutation.isPending ? "Mapping..." : "Generate Mind Map"}
        </Button>
      </Card>

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Concept Connections ({data.edges?.length || 0})</h2>
            <div className="space-y-2">
              {data.edges?.map((e: any, i: number) => (
                <div key={i} className="flex items-center gap-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2">
                  <span className="font-semibold text-brand-600">{e.from}</span>
                  <span className="text-slate-400">→</span>
                  <span>{e.to}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Graphviz DOT Specification</h2>
            <pre className="rounded-xl bg-slate-900 text-slate-100 p-4 text-xs overflow-x-auto">{data.dot_code}</pre>
          </Card>
        </div>
      )}
    </div>
  );
};
