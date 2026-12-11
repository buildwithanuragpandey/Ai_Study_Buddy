import React from "react";
import { clsx } from "clsx";

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, children, ...props }) => (
  <div
    className={clsx(
      "rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/80 dark:bg-[#14182B]/75 backdrop-blur-md shadow-[0_8px_30px_rgba(15,23,42,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)] hover:border-brand-300/60 dark:hover:border-brand-500/30 transition-all duration-200",
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }
> = ({ variant = "primary", className, children, ...props }) => {
  const variants = {
    primary:
      "bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-700 hover:to-violet-700 text-white shadow-sm shadow-brand-600/20",
    secondary:
      "bg-slate-100 hover:bg-slate-200/80 dark:bg-[#1C2138] dark:hover:bg-[#242A45] text-slate-900 dark:text-slate-100 border border-slate-200/60 dark:border-slate-700/60",
    ghost: "hover:bg-slate-100 dark:hover:bg-[#1C2138] text-slate-700 dark:text-slate-300",
    danger: "bg-rose-600 hover:bg-rose-700 text-white shadow-sm",
  };
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};
