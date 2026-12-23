import { cn } from '../../utils/cn';

export default function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={cn(
        'glass-card p-6',
        hover &&
          'hover:-translate-y-0.5 hover:border-brand-300/70 hover:shadow-md dark:hover:border-brand-500/30',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
