import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card } from "@/components/ui/Card";

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [goal, setGoal] = useState(user?.daily_goal_minutes || 30);
  const [level, setLevel] = useState(user?.preferred_level || "intermediate");
  const [saved, setSaved] = useState(false);

  const { data: raiStatus } = useQuery({
    queryKey: ["rai-status"],
    queryFn: () => apiRequest("/responsible-ai/status"),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ full_name: fullName, daily_goal_minutes: goal, preferred_level: level }),
      }),
    onSuccess: async () => {
      await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Provider Status</h1>
        <p className="text-sm text-slate-500">Manage your learning preferences and inspect AI provider configuration.</p>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold">Profile & Learning Goals</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Daily Goal (minutes)</label>
            <input
              type="number"
              min={5}
              max={480}
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Default Explanation Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="university">University</option>
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : "Save Preferences"}
          </Button>
          {saved && <span className="text-xs text-emerald-600 font-medium">Saved!</span>}
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> AI & Guardrail Configuration
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
            <div className="font-semibold">IBM watsonx.ai</div>
            <div className="text-slate-500 mt-1">
              Status: {raiStatus?.ai_providers?.watsonx_configured ? "Configured" : "Not configured (Local fallback active)"}
            </div>
            <div className="text-slate-500">Model: {raiStatus?.ai_providers?.watsonx_model}</div>
          </div>
          <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
            <div className="font-semibold">Groq Cloud</div>
            <div className="text-slate-500 mt-1">
              Status: {raiStatus?.ai_providers?.groq_configured ? "Configured" : "Not configured"}
            </div>
            <div className="text-slate-500">Model: {raiStatus?.ai_providers?.groq_model}</div>
          </div>
        </div>
      </Card>
    </div>
  );
};

