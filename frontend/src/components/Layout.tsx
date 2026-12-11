import React, { useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  ChevronLeft,
  ChevronRight,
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
  Search,
  Settings,
  ShieldCheck,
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
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ["gamification-stats"],
    queryFn: () => apiRequest("/gamification/stats"),
  });

  const isTeacherOrAdmin = user?.role === "teacher" || user?.role === "admin";

  const allNavItems = useMemo(() => {
    const base = NAV_GROUPS.flatMap((g) => g.items);
    if (isTeacherOrAdmin) {
      base.push(
        { to: "/teacher", label: "Teacher Hub", icon: Users },
        { to: "/responsible-ai", label: "Responsible AI", icon: ShieldCheck }
      );
    }
    return base;
  }, [isTeacherOrAdmin]);

  const currentPageTitle =
    allNavItems.find((item) => item.to === location.pathname)?.label || "Overview";

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allNavItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [searchQuery, allNavItems]);

  const renderSidebar = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col overflow-hidden p-3.5">
        <div className={`shrink-0 flex items-center ${isCompact ? "justify-center" : "justify-between"} px-1.5 py-2 mb-3`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-md shadow-brand-600/25">
              <Brain className="h-5 w-5" />
            </div>
            {!isCompact && (
              <div className="truncate">
                <div className="text-sm font-bold tracking-tight">STUDY BUDDY AI</div>
                <div className="text-[10px] font-semibold text-brand-600 dark:text-brand-400">Adaptive Ecosystem</div>
              </div>
            )}
          </div>
          {!isMobile && (
            <button
              onClick={() => setCollapsed((c) => !c)}
              aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:inline-flex rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1C2138]"
            >
              {isCompact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                {!isCompact && (
                  <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {group.title}
                  </div>
                )}
                <div className="space-y-0.5">
                  {group.items.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === "/"}
                      title={isCompact ? label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center ${isCompact ? "justify-center px-2" : "gap-3 px-3"} rounded-xl py-2 text-sm font-medium transition-all ${
                          isActive
                            ? "bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-200 shadow-xs"
                            : "text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-[#1C2138]"
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCompact && <span className="truncate">{label}</span>}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}

            {isTeacherOrAdmin && (
              <div>
                {!isCompact && (
                  <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Faculty & Governance
                  </div>
                )}
                <div className="space-y-0.5">
                  <NavLink
                    to="/teacher"
                    title={isCompact ? "Teacher Hub" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center ${isCompact ? "justify-center px-2" : "gap-3 px-3"} rounded-xl py-2 text-sm font-medium transition-all ${
                        isActive
                          ? "bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-200"
                          : "text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-[#1C2138]"
                      }`
                    }
                  >
                    <Users className="h-4 w-4 shrink-0" />
                    {!isCompact && <span>Teacher Hub</span>}
                  </NavLink>
                  <NavLink
                    to="/responsible-ai"
                    title={isCompact ? "Responsible AI" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center ${isCompact ? "justify-center px-2" : "gap-3 px-3"} rounded-xl py-2 text-sm font-medium transition-all ${
                        isActive
                          ? "bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-200"
                          : "text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-[#1C2138]"
                      }`
                    }
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    {!isCompact && <span>Responsible AI</span>}
                  </NavLink>
                </div>
              </div>
            )}
          </nav>

        <div className="mt-auto shrink-0 border-t border-slate-200/80 dark:border-slate-800/80 pt-3 space-y-2">
          <div className={`flex items-center ${isCompact ? "justify-center" : "justify-between px-2"}`}>
            {!isCompact && (
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">{user?.full_name || user?.email}</div>
                <div className="text-[11px] capitalize text-slate-500">{user?.role}</div>
              </div>
            )}
            <button
              onClick={toggle}
              aria-label="Toggle theme"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1C2138]"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <button
            onClick={logout}
            title={isCompact ? "Sign out" : undefined}
            className={`flex w-full items-center ${isCompact ? "justify-center" : "gap-2 px-3"} rounded-xl py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F7F8FC] dark:bg-[#0B0D18] bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.09),_transparent_50%)] dark:bg-[radial-gradient(ellipse_at_top_right,_rgba(124,58,237,0.16),_transparent_55%)]">
      <aside
        className={`hidden lg:flex lg:flex-col sticky top-0 h-screen shrink-0 border-r border-slate-200/70 dark:border-white/10 bg-white/75 dark:bg-[#111424]/75 backdrop-blur-xl transition-all duration-200 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-64 bg-white dark:bg-[#111424] z-10">{renderSidebar(true)}</aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Minimal Top Navigation */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200/60 dark:border-white/10 bg-white/70 dark:bg-[#111424]/70 backdrop-blur-xl px-4 lg:px-8 py-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="lg:hidden">
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h2 className="text-sm font-bold tracking-tight truncate">{currentPageTitle}</h2>
          </div>

          {/* Quick Jump Search */}
          <div className="relative hidden md:block w-64 lg:w-80">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Jump to section..."
              className="w-full rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#14182B] pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14182B] shadow-lg p-1 z-30">
                {searchResults.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      onClick={() => {
                        navigate(item.to);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-[#1C2138]"
                    >
                      <Icon className="h-3.5 w-3.5 text-brand-500" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              <span>{stats?.streak ?? 0}d</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-950/50 border border-brand-200/70 dark:border-brand-800/60 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:text-brand-300">
              <span>{stats?.xp ?? 0} XP</span>
              <span className="hidden sm:inline text-[10px] opacity-75">· {stats?.level || "Beginner"}</span>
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
