import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  FileText,
  Flame,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Layers,
  LogOut,
  Map,
  Menu,
  Moon,
  Network,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { apiRequest } from "@/lib/api";

const NAV_GROUPS = [
  {
    title: "Core Workspace",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard },
      { to: "/tutor", label: "AI Tutor", icon: Bot },
      { to: "/my-learning", label: "My Learning", icon: BookOpen },
      { to: "/materials", label: "Study Materials", icon: FileText },
    ],
  },
  {
    title: "Practice & Mastery",
    items: [
      { to: "/quizzes", label: "Practice & Quizzes", icon: HelpCircle },
      { to: "/flashcards", label: "Flashcards", icon: Layers },
      { to: "/mind-maps", label: "Mind Maps", icon: Network },
      { to: "/exam-prep", label: "Exam Preparation", icon: GraduationCap },
      { to: "/roadmap", label: "Study Roadmap", icon: Map },
    ],
  },
  {
    title: "Insights & Profile",
    items: [
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
      { to: "/achievements", label: "Achievements", icon: Award },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const { data: stats } = useQuery({
    queryKey: ["gamification-stats"],
    queryFn: () => apiRequest("/gamification/stats"),
  });

  const isTeacherOrAdmin = user?.role === "teacher" || user?.role === "admin";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="overflow-y-auto pr-1">
        <div className="flex items-center gap-3 px-2 py-2.5 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-md shadow-brand-600/25">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight">AI Study Buddy</div>
            <div className="text-[11px] font-semibold text-brand-600 dark:text-brand-400">2.0 Adaptive Ecosystem</div>
          </div>
        </div>

        <nav className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                        isActive
                          ? "bg-gradient-to-r from-brand-50 to-indigo-50/70 text-brand-700 dark:from-brand-900/40 dark:to-indigo-900/30 dark:text-brand-100 shadow-sm"
                          : "text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-slate-800/60"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}

          {isTeacherOrAdmin && (
            <div>
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Faculty & Governance
              </div>
              <div className="space-y-0.5">
                <NavLink
                  to="/teacher"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                      isActive
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-100"
                        : "text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-slate-800/60"
                    }`
                  }
                >
                  <Users className="h-4 w-4 shrink-0" />
                  <span>Teacher Hub</span>
                </NavLink>
                <NavLink
                  to="/responsible-ai"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                      isActive
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-100"
                        : "text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-slate-800/60"
                    }`
                  }
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Responsible AI</span>
                </NavLink>
              </div>
            </div>
          )}
        </nav>
      </div>

      <div className="border-t border-slate-200/80 dark:border-slate-800 pt-3 mt-3 space-y-2">
        <div className="flex items-center justify-between px-2">
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold">{user?.full_name || user?.email}</div>
            <div className="text-[11px] capitalize text-slate-500">{user?.role}</div>
          </div>
          <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-white dark:bg-slate-900 z-10">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-4 lg:px-8 py-2.5">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="lg:hidden">
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="lg:hidden text-sm font-bold">AI Study Buddy 2.0</span>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" />
              Adaptive Learning Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              <span>{stats?.streak ?? 0}d</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-950/40 border border-brand-200/70 dark:border-brand-800/60 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:text-brand-300">
              <span>{stats?.xp ?? 0} XP</span>
              <span className="text-[10px] opacity-75">· {stats?.level || "Beginner"}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
