import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Award, Flame, Trophy } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Card } from "@/components/ui/Card";

export const AchievementsPage: React.FC = () => {
  const { data: stats } = useQuery({
    queryKey: ["gamification-stats"],
    queryFn: () => apiRequest("/gamification/stats"),
  });

  const { data: board } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => apiRequest("/gamification/leaderboard"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Achievements & Leaderboard</h1>
        <p className="text-sm text-slate-500">Idempotent XP rewards, learning streaks, badges, and global rankings.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="text-xs text-slate-500">Total XP</div>
          <div className="text-2xl font-bold mt-1">{stats?.xp ?? 0}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Flame className="h-3.5 w-3.5 text-amber-500" /> Current Streak
          </div>
          <div className="text-2xl font-bold mt-1">{stats?.streak ?? 0} Days</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-slate-500">Scholar Rank</div>
          <div className="text-2xl font-bold mt-1 text-brand-600">{stats?.level || "Beginner"}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Award className="h-4 w-4 text-brand-500" /> Unlocked Badges
          </h2>
          {stats?.badges?.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {stats.badges.map((b: any) => (
                <div key={b.code} className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
                  <div className="text-sm font-semibold">{b.name}</div>
                  <div className="text-[11px] text-slate-500">Unlocked {b.unlocked_at?.slice(0, 10)}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Complete a quiz or focus session to unlock your first badge.</p>
          )}
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" /> Global Leaderboard
          </h2>
          <div className="space-y-2">
            {(board?.entries || []).map((entry: any) => (
              <div
                key={entry.rank}
                className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-400 w-5">#{entry.rank}</span>
                  <span className="font-medium">{entry.display_name}</span>
                </div>
                <div className="text-xs font-semibold text-brand-600">
                  {entry.xp} XP · {entry.level}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

