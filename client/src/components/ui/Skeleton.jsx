import { cn } from '../../utils/cn';

export default function Skeleton({ className = '' }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-slate-200/80 dark:bg-white/[0.06]',
        className
      )}
    />
  );
}
