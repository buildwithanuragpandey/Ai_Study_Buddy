import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play, RotateCcw, Timer } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const AnalyticsPage: React.FC = () => {
  const qc = useQueryClient();
  const [focusMins, setFocusMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [goalText, setGoalText] = useState("");

  const { data: analytics } = useQuery({
    queryKey: ["gamification-analytics"],
    queryFn: () => apiRequest("/gamification/analytics"),
  });

  const logFocusMutation = useMutation({
    mutationFn: () =>
      apiRequest("/gamification/xp", {
        method: "POST",
        body: JSON.stringify({
          amount: focusMins,
          activity_type: `Focus Session: ${goalText || "Deep Study"}`,
          idempotency_key: `focus_${Date.now()}`,
          minutes: focusMins,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gamification-analytics"] });
      qc.invalidateQueries({ queryKey: ["gamification-stats"] });
    },
  });

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          logFocusMutation.mutate();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Learning Analytics & Focus Timer</h1>
        <p className="text-sm text-slate-500">Track study minutes over time and log Pomodoro focus sessions.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Timer className="h-4 w-4 text-brand-500" /> Smart Focus Timer
          </div>
          <input
            value={goalText}
            onChange={(e) => setGoalText(e.target.value)}
            placeholder="Session goal (e.g., Chapter 4 Review)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <div className="text-center py-4">
            <div className="text-5xl font-bold tabular-nums tracking-tight text-brand-600">
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              className="flex-1"
              onClick={() => setRunning((r) => !r)}
            >
              <Play className="h-4 w-4" /> {running ? "Pause" : "Start"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(focusMins * 60);
              }}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Duration: {focusMins} min</span>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={focusMins}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFocusMins(v);
                if (!running) setSecondsLeft(v * 60);
              }}
            />
          </div>
          <Button
            variant="secondary"
            className="w-full text-xs"
            onClick={() => logFocusMutation.mutate()}
            disabled={logFocusMutation.isPending}
          >
            Complete & Log {focusMins} min Session
          </Button>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold mb-4">7-Day Study Minutes Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.daily_series || []}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="minutes" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};

