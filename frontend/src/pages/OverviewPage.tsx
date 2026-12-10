import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card } from "@/components/ui/Card";

export const OverviewPage: React.FC = () => {
  const { user } = useAuth();

  const { data: stats } = useQuery({
    queryKey: ["gamification-stats"],
    queryFn: () => apiRequest("/gamification/stats"),
  });

  const { data: analytics } = useQuery({
    queryKey: ["gamification-analytics"],
    queryFn: () => apiRequest("/gamification/analytics"),
  });

  const { data: recs } = useQuery({
    queryKey: ["adaptive-recommendations"],
    queryFn: () => apiRequest("/adaptive/recommendations"),
  });

  const goalMinutes = stats?.daily_goal_minutes || user?.daily_goal_minutes || 30;
  const todayMinutes = stats?.today_minutes || 0;
  const goalPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));
  const topRec = recs?.recommendations?.[0];

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back, {user?.full_name || "Learner"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Your adaptive learning workspace, mastery progress, and revision queue.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/tutor">
            <Button>
              <Sparkles className="h-4 w-4" /> Open AI Tutor
            </Button>
          </Link>
          <Link to="/materials">
            <Button variant="secondary">Upload Study Material</Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Daily Learning Goal</span>
            <Target className="h-4 w-4 text-brand-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {todayMinutes} / {goalMinutes} min
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${goalPct}%` }} />
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Study Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats?.streak ?? 0} Days</div>
          <div className="mt-1 text-xs text-slate-500">
            Rank: <span className="font-semibold text-brand-600">{stats?.level || "Beginner"}</span> ({stats?.xp ?? 0} XP)
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Learning Time</span>
            <Clock className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats?.total_minutes ?? 0} mins</div>
          <div className="mt-1 text-xs text-slate-500">Logged across quizzes, focus & tutor</div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Overall Topic Mastery</span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{Math.round(recs?.overall_mastery ?? 0)}%</div>
          <div className="mt-1 text-xs text-slate-500">
            {recs?.due_revisions?.length ?? 0} topics due for spaced review
          </div>
        </Card>
      </div>

      {/* Recommended Next Action + Weekly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">Weekly Study Performance</h2>
            <span className="text-xs text-slate-500">Minutes per day (last 7 days)</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.daily_series || []}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="minutes" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-900/40 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:text-brand-200">
              <Sparkles className="h-3.5 w-3.5" /> Recommended Next Action
            </span>
            {topRec ? (
              <>
                <h3 className="text-lg font-bold">{topRec.topic_name}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{topRec.reason}</p>
                <div className="text-xs text-slate-500">
                  Suggested difficulty:{" "}
                  <span className="font-semibold capitalize">{topRec.recommended_difficulty}</span>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Complete your diagnostic assessment in My Learning to unlock personalized recommendations.
              </p>
            )}
          </div>
          <Link to="/my-learning">
            <Button className="w-full justify-between">
              Go to Adaptive Plan <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      </div>

      {/* Upcoming Revisions & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-semibold mb-3">Upcoming Spaced Revisions</h2>
          {recs?.due_revisions?.length ? (
            <ul className="space-y-2">
              {recs.due_revisions.map((item: any) => (
                <li
                  key={item.topic_id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2.5 text-sm"
                >
                  <div>
                    <div className="font-medium">{item.topic_name}</div>
                    <div className="text-xs text-slate-500">{item.subject}</div>
                  </div>
                  <span className="rounded-lg bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    {Math.round(item.mastery_score)}% mastery
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No overdue revisions right now. Great job staying on track!</p>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold mb-3">Recent Learning Activities</h2>
          {analytics?.recent_activities?.length ? (
            <ul className="space-y-2">
              {analytics.recent_activities.map((act: any) => (
                <li
                  key={act.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2.5 text-sm"
                >
                  <span className="font-medium">{act.activity_type}</span>
                  <span className="text-xs text-slate-500">
                    {act.minutes} min · {act.date}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No activities logged yet. Start a quiz or focus session!</p>
          )}
        </Card>
      </div>
    </motion.div>
  );
};

