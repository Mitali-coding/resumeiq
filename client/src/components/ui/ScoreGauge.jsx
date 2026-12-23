import { motion } from 'framer-motion';

/**
 * Animated circular SVG gauge for displaying 0-100 match or ATS scores.
 */
export default function ScoreGauge({ score = 0, size = 148, strokeWidth = 12, label = 'Match Score' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const getColor = (val) => {
    if (val >= 75) return { stroke: '#10b981', text: 'text-emerald-600 dark:text-emerald-400', tag: 'Strong Match' };
    if (val >= 50) return { stroke: '#f59e0b', text: 'text-amber-600 dark:text-amber-400', tag: 'Good Potential' };
    return { stroke: '#f43f5e', text: 'text-rose-600 dark:text-rose-400', tag: 'Needs Work' };
  };

  const palette = getColor(clamped);

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="-rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-white/10"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-extrabold tracking-tight ${palette.text}`}>
            {clamped}%
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </span>
        </div>
      </div>
      <span className={`mt-2 text-xs font-semibold ${palette.text}`}>{palette.tag}</span>
    </div>
  );
}
