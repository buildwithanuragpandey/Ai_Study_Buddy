import React from "react";
import { motion } from "framer-motion";

export const HeroStudyIllustration: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg
    viewBox="0 0 260 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="heroCardGrad" x1="0" y1="0" x2="260" y2="180" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#c7d2fe" stopOpacity="0.06" />
      </linearGradient>
    </defs>

    {/* Connecting neural lines */}
    <path d="M55 120 L130 62 L205 98" stroke="#e0e7ff" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="4 4" />
    <path d="M130 62 L130 132" stroke="#e0e7ff" strokeOpacity="0.35" strokeWidth="2" />

    {/* Floating glass card */}
    <motion.rect
      x="68"
      y="40"
      width="124"
      height="92"
      rx="18"
      fill="url(#heroCardGrad)"
      stroke="#ffffff"
      strokeOpacity="0.35"
      strokeWidth="1.5"
      animate={{ y: [40, 35, 40] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
    />

    {/* Progress bars inside card */}
    <rect x="86" y="64" width="64" height="8" rx="4" fill="#ffffff" fillOpacity="0.85" />
    <rect x="86" y="82" width="88" height="6" rx="3" fill="#e0e7ff" fillOpacity="0.55" />
    <rect x="86" y="96" width="52" height="6" rx="3" fill="#e0e7ff" fillOpacity="0.4" />

    {/* Glowing knowledge nodes */}
    <motion.circle
      cx="55"
      cy="120"
      r="12"
      fill="#34d399"
      fillOpacity="0.9"
      animate={{ scale: [1, 1.12, 1] }}
      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
    />
    <motion.circle
      cx="205"
      cy="98"
      r="14"
      fill="#fbbf24"
      fillOpacity="0.9"
      animate={{ scale: [1, 1.15, 1] }}
      transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
    />
    <circle cx="130" cy="30" r="8" fill="#a5b4fc" />
  </svg>
);

export const TutorAvatarIllustration: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg
    viewBox="0 0 96 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="tutorOrb" x1="12" y1="12" x2="84" y2="84" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#8b5cf6" />
      </linearGradient>
    </defs>
    <circle cx="48" cy="48" r="40" fill="url(#tutorOrb)" fillOpacity="0.14" />
    <circle cx="48" cy="48" r="28" fill="url(#tutorOrb)" />
    <path
      d="M48 31 L52 43 L64 47 L52 51 L48 63 L44 51 L32 47 L44 43 Z"
      fill="#ffffff"
    />
  </svg>
);
