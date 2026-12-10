import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const ResponsibleAIPage: React.FC = () => {
  const qc = useQueryClient();
  const [testInput, setTestInput] = useState("");
  const [evalResult, setEvalResult] = useState<any>(null);

  const { data: events = [] } = useQuery<any[]>({
    queryKey: ["rai-events"],
    queryFn: () => apiRequest("/responsible-ai/events"),
  });

  const evalMutation = useMutation({
    mutationFn: () =>
      apiRequest("/responsible-ai/evaluate", {
        method: "POST",
        body: JSON.stringify({ text: testInput }),
      }),
    onSuccess: (data) => {
      setEvalResult(data);
      qc.invalidateQueries({ queryKey: ["rai-events"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Responsible AI Governance Dashboard</h1>
        <p className="text-sm text-slate-500">
          Monitor prompt injection defenses, PII minimization, and IBM Granite Guardian evaluations.
        </p>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> Live Guardrail Tester
        </h2>
        <div className="flex gap-2">
          <input
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            placeholder="Test prompt injection, jailbreak, or PII redaction..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <Button onClick={() => evalMutation.mutate()} disabled={!testInput.trim()}>
            Evaluate
          </Button>
        </div>
        {evalResult && (
          <pre className="rounded-xl bg-slate-900 text-slate-100 p-3 text-xs overflow-x-auto">
            {JSON.stringify(evalResult, null, 2)}
          </pre>
        )}
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="text-base font-semibold">Recent Safety Events ({events.length})</h2>
        {events.length === 0 ? (
          <p className="text-sm text-slate-500">No safety events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Direction</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Severity</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Provider</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {events.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2 pr-3 capitalize">{e.direction}</td>
                    <td className="py-2 pr-3 font-medium">{e.category}</td>
                    <td className="py-2 pr-3 capitalize">{e.severity}</td>
                    <td className="py-2 pr-3 capitalize">{e.action_taken}</td>
                    <td className="py-2 pr-3">{e.provider}</td>
                    <td className="py-2 text-slate-500">{e.details_summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

