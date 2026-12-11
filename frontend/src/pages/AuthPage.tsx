import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  Bot,
  Brain,
  Eye,
  EyeOff,
  FileText,
  GitBranch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button, Card } from "@/components/ui/Card";

const schema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().optional(),
  role: z.enum(["student", "teacher", "admin"]).default("student"),
});

type FormValues = z.infer<typeof schema>;

const HIGHLIGHTS = [
  {
    icon: Bot,
    title: "6-Mode AI Tutor",
    desc: "Concept, Socratic, Exam Prep, Coding Mentor, Research & Revision Coach.",
  },
  {
    icon: FileText,
    title: "Grounded Document RAG",
    desc: "Upload PDFs or notes and get answers with verifiable page-level citations.",
  },
  {
    icon: GitBranch,
    title: "Adaptive Knowledge Graph",
    desc: "Detects prerequisite gaps, calibrates confidence, and schedules SM-2 reviews.",
  },
  {
    icon: ShieldCheck,
    title: "Responsible AI Guardrails",
    desc: "Prompt injection defense, PII minimization, and IBM Granite Guardian checks.",
  },
];

export const AuthPage: React.FC = () => {
  const { login, register: signup } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: "student" },
  });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    if (isRegister && !values.fullName?.trim()) {
      setFieldError("fullName", { message: "Full name is required" });
      return;
    }
    try {
      if (isRegister) {
        await signup(values.email, values.password, values.fullName!.trim(), values.role);
      } else {
        await login(values.email, values.password);
      }
    } catch (e: any) {
      setError(e.message || "Authentication failed");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#F7F8FC] dark:bg-[#0B0D18] p-4 md:p-8">
      {/* Subtle ambient background glow */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-brand-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-violet-500/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Product Identity & Value Proposition */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-200/80 dark:border-brand-500/30 bg-white/80 dark:bg-[#14182B]/80 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-brand-700 dark:text-brand-300 shadow-xs">
            <Brain className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <span>STUDY BUDDY AI 2.0 · Adaptive Learning Ecosystem</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              Learn Smarter with{" "}
              <span className="bg-gradient-to-r from-brand-600 to-violet-500 bg-clip-text text-transparent">
                Adaptive, Responsible AI
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              STUDY BUDDY AI goes beyond generic chatbots. It tracks your topic mastery, uncovers prerequisite knowledge gaps, grounds answers in your own study materials, and adapts revision to help you achieve measurable outcomes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/75 dark:bg-[#14182B]/70 backdrop-blur-md p-4 shadow-xs"
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-600/20 text-brand-600 dark:text-brand-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h2>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Right Column: Frosted-Glass Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="lg:col-span-5 w-full max-w-md mx-auto"
        >
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="text-center space-y-1">
              <h2 className="text-xl font-bold tracking-tight">
                {isRegister ? "Create your account" : "Welcome back"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isRegister
                  ? "Start your personalized learning journey"
                  : "Sign in to continue to your learning workspace"}
              </p>
            </div>

            <div className="flex rounded-xl bg-slate-100 dark:bg-[#0B0D18]/80 p-1">
              <button
                type="button"
                onClick={() => setIsRegister(false)}
                className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition ${
                  !isRegister ? "bg-white dark:bg-[#1C2138] shadow-sm" : "text-slate-500"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setIsRegister(true)}
                className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition ${
                  isRegister ? "bg-white dark:bg-[#1C2138] shadow-sm" : "text-slate-500"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    {...register("fullName")}
                    required
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-rose-500">{errors.fullName.message}</p>}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium mb-1">
                  Email <span className="text-rose-500">*</span>
                </label>
                <input
                  {...register("email")}
                  required
                  type="email"
                  placeholder="you@university.edu"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    {...register("password")}
                    required
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>}
              </div>

              {isRegister && (
                <div>
                  <label className="block text-xs font-medium mb-1">Account Role</label>
                  <select
                    {...register("role")}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14182B] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher / Instructor</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              )}

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
              </Button>
            </form>

            <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Responsible AI Guardrails
              </span>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-brand-500" /> Adaptive Mastery Engine
              </span>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};
