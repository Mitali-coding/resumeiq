import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Sparkles, Wand2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';

export default function BulletImproverPage() {
  const [bullet, setBullet] = useState('');
  const [role, setRole] = useState('');
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (bullet.trim().length < 8) {
      toast.error('Enter a resume bullet point of at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/ai/improve-bullet', { bullet, role, context });
      setResult(data);
      toast.success('Generated 3 stronger bullet rewrites!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      toast.error('Could not copy text.');
    }
  };

  return (
    <DashboardLayout
      title="Bullet Point Improver"
      subtitle="Transform weak duties into 3 metric-driven, high-impact resume bullets"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Weak bullet point
              </label>
              <textarea
                rows={3}
                value={bullet}
                onChange={(e) => setBullet(e.target.value)}
                placeholder="e.g., Worked on backend APIs and fixed bugs for the customer dashboard."
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Target Role (optional)"
                placeholder="e.g., Full Stack Developer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
              <Input
                label="Extra Context (optional)"
                placeholder="e.g., Node.js, team of 4, reduced latency"
                value={context}
                onChange={(e) => setContext(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="lg" loading={loading}>
                <Wand2 className="h-4 w-4" />
                Rewrite with AI
              </Button>
            </div>
          </form>
        </Card>

        {result && (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-brand-500" />
              3 Stronger Alternatives
            </h2>

            {result.improvements.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
              >
                <Card className="p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <Badge variant="primary">{item.focus}</Badge>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.rewritten, idx)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-slate-900 dark:text-white">
                    {item.rewritten}
                  </p>
                  {item.whyItWorks && (
                    <p className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Why it works:{' '}
                      </span>
                      {item.whyItWorks}
                    </p>
                  )}
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
