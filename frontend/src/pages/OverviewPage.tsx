import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Clock,
  FileText,
  Flame,
  HelpCircle,
  Play,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card } from "@/components/ui/Card";
import { HeroStudyIllustration } from "@/components/ui/Illustrations";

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

  const { data: profile } = useQuery({
    queryKey: ["adaptive-profile"],
    queryFn: () => apiRequest("/adaptive/profile"),
  });

  const goalMinutes = stats?.daily_goal_minutes || user?.daily_goal_minutes || 30;
  const todayMinutes = stats?.today_minutes || 0;
  const goalPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));
  const topRec = recs?.recommendations?.[0];
  const topicMasteries: any[] = profile?.topic_masteries || [];

  const masteryChartData = topicMasteries.slice(0, 6).map((m) => ({
    topic: m.topic_name.length > 14 ? m.topic_name.slice(0, 12) + "…" : m.topic_name,
    Mastery: Math.round(m.mastery_score),
    Confidence: Math.round(m.confidence_rating),
  }));

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (goalPct / 100) * circumference;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
      }}
      className="space-y-6"
    >
      {/* Compact Premium Hero Banner */}
      <motion.div
        variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 via-violet-600 to-indigo-600 px-6 py-6 md:px-8 md:py-7 text-white shadow-lg shadow-brand-600/20"
      >
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.22, 0.35, 0.22] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full bg-white/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" /> STUDY BUDDY AI · Adaptive Workspace
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Welcome back, {user?.full_name || "Learner"}
            </h1>
            <p className="text-sm text-indigo-100">
              Your focus today brings you one step closer to mastery.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link to="/my-learning">
                <Button className="bg-white text-brand-700 hover:bg-indigo-50 shadow-none">
                  <Play className="h-4 w-4 fill-current" /> Continue Learning
                </Button>
              </Link>
              <Link to="/tutor">
                <Button className="bg-white/15 hover:bg-white/25 text-white border border-white/20 shadow-none">
                  <Bot className="h-4 w-4" /> AI Tutor
                </Button>
              </Link>
              <Link to="/materials">
                <Button className="bg-white/15 hover:bg-white/25 text-white border border-white/20 shadow-none">
                  <FileText className="h-4 w-4" /> Upload Material
                </Button>
              </Link>
              <Link to="/quizzes">
                <Button className="bg-white/15 hover:bg-white/25 text-white border border-white/20 shadow-none">
                  <HelpCircle className="h-4 w-4" /> Quick Quiz
                </Button>
              </Link>
            </div>
          </div>
          <HeroStudyIllustration className="hidden xl:block w-52 h-36 shrink-0" />
        </div>
      </motion.div>

      {/* 4 Refined Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex items-center justify-between hover:-translate-y-0.5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Target className="h-3.5 w-3.5 text-brand-500" /> Daily Learning Goal
            </div>
            <div className="mt-2 text-2xl font-bold">
              {todayMinutes} <span className="text-sm font-medium text-slate-400">/ {goalMinutes}m</span>
            </div>
          </div>
          <svg className="h-14 w-14 -rotate-90" viewBox="0 0 52 52">
            <circle cx="26" cy="26" r={radius} fill="none" stroke="currentColor" strokeWidth="5" className="text-slate-100 dark:text-slate-800" />
            <circle
              cx="26"
              cy="26"
              r={radius}
              fill="none"
              stroke="#6366f1"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
        </Card>

        <Card className="p-5 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Study Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats?.streak ?? 0} Days</div>
          <div className="mt-1 text-xs text-slate-500">
            Rank: <span className="font-semibold text-brand-600 dark:text-brand-400">{stats?.level || "Beginner"}</span> · {stats?.xp ?? 0} XP
          </div>
        </Card>

        <Card className="p-5 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Learning Time</span>
            <Clock className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats?.total_minutes ?? 0} mins</div>
          <div className="mt-1 text-xs text-slate-500">Logged across quizzes, focus & tutor</div>
        </Card>

        <Card className="p-5 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Overall Topic Mastery</span>
            <TrendingUp className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{Math.round(recs?.overall_mastery ?? 0)}%</div>
          <div className="mt-1 text-xs text-slate-500">
            {recs?.due_revisions?.length ?? 0} topics due for spaced review
          </div>
        </Card>
      </div>

      {/* Continue Learning Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">Continue Learning</h2>
          <Link to="/my-learning" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
            View all topics →
          </Link>
        </div>

        {topicMasteries.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topicMasteries.slice(0, 3).map((m) => (
              <Card key={m.topic_id} className="p-5 flex flex-col justify-between space-y-4 hover:-translate-y-0.5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-brand-600 dark:text-brand-400">{m.subject_name}</span>
                    <span className="capitalize text-slate-400">{m.recommended_difficulty}</span>
                  </div>
                  <div className="text-sm font-bold">{m.topic_name}</div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-500 to-violet-500 rounded-full"
                      style={{ width: `${Math.round(m.mastery_score)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{Math.round(m.mastery_score)}% mastery</span>
                    <span>Next review: {m.interval_days}d</span>
                  </div>
                </div>
                <Link to="/my-learning">
                  <Button variant="secondary" className="w-full text-xs py-1.5">
                    Continue
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-dashed">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 dark:bg-brand-900/30 text-brand-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">Start your adaptive learning journey</div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Log your first topic assessment in My Learning or take a Quick Quiz to unlock personalized mastery tracking.
                </p>
              </div>
            </div>
            <Link to="/my-learning">
              <Button className="shrink-0 text-xs">Explore Topics</Button>
            </Link>
          </Card>
        )}
      </div>

      {/* Weekly Performance + AI Recommended Next Action */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Weekly Study Performance</h2>
              <p className="text-xs text-slate-500">Minutes studied per day (last 7 days)</p>
            </div>
          </div>
          <div className="h-64">
            {(analytics?.daily_series || []).some((d: any) => d.minutes > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics?.daily_series || []}>
                  <defs>
                    <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="minutes" stroke="#6366f1" strokeWidth={2.5} fill="url(#studyGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6">
                <Clock className="h-7 w-7 text-brand-500 mb-2" />
                <div className="text-sm font-semibold">No study sessions logged this week</div>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Complete a Focus Timer session or Quick Quiz to see your daily study trend here.
                </p>
                <Link to="/analytics" className="mt-3">
                  <Button variant="secondary" className="text-xs py-1.5">
                    Start Focus Timer
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6 flex flex-col justify-between space-y-4 border-brand-200/60 dark:border-brand-800/50">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-900/40 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:text-brand-200">
              <Sparkles className="h-3.5 w-3.5" /> AI Recommended Next Action
            </span>
            {topRec ? (
              <>
                <h3 className="text-lg font-bold">{topRec.topic_name}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{topRec.reason}</p>
                <div className="text-xs text-slate-500">
                  Suggested difficulty:{" "}
                  <span className="font-semibold capitalize text-brand-600 dark:text-brand-400">
                    {topRec.recommended_difficulty}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Complete a topic check-in in My Learning to receive prerequisite-aware recommendations.
              </p>
            )}
          </div>
          <Link to="/my-learning">
            <Button className="w-full justify-between">
              Start Learning <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      </div>

      {/* Mastery vs Confidence + Spaced Revisions + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-semibold mb-1">Mastery vs. Confidence</h2>
          <p className="text-xs text-slate-500 mb-4">Calibration across practiced topics</p>
          {masteryChartData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={masteryChartData}>
                  <XAxis dataKey="topic" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Mastery" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Confidence" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Practice topics in My Learning to see your calibration chart.</p>
          )}
        </Card>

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
                    {Math.round(item.mastery_score)}%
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
              {analytics.recent_activities.slice(0, 5).map((act: any) => (
                <li
                  key={act.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2.5 text-sm"
                >
                  <span className="font-medium truncate pr-2">{act.activity_type}</span>
                  <span className="text-xs text-slate-500 shrink-0">
                    {act.minutes}m · {act.date}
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
