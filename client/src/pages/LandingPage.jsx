import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Gauge,
  Radar,
  ShieldCheck,
  Sparkles,
  Users,
  Wand2,
  UploadCloud,
  Target,
  BarChart3,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import ScoreGauge from '../components/ui/ScoreGauge';

const features = [
  {
    icon: FileSearch,
    title: 'AI Resume Parsing',
    description:
      'Convert PDF or DOCX resumes into clean, structured JSON covering skills, experience, projects, education, and certifications.',
  },
  {
    icon: Target,
    title: 'Smart Job Matching',
    description:
      'Paste any job description and get an instant 0–100 match score with matched vs. missing skills and prioritized suggestions.',
  },
  {
    icon: ShieldCheck,
    title: 'ATS-Friendliness Audit',
    description:
      'Catch missing sections, weak keywords, formatting issues, and unquantified bullets before an ATS filters you out.',
  },
  {
    icon: Wand2,
    title: 'Bullet Point Improver',
    description:
      'Turn passive duties into 3 crisp, action-verb-led, metric-driven achievements tailored to your target role.',
  },
  {
    icon: Radar,
    title: 'Section Strength Radar',
    description:
      'Visualize your resume strength across Summary, Skills, Experience, Education, and Projects on an interactive radar chart.',
  },
  {
    icon: Users,
    title: 'Recruiter Ranking Mode',
    description:
      'Batch-upload up to 20 candidate resumes against one JD, filter by score or skill, compare side-by-side, and export CSV.',
  },
];

const steps = [
  {
    step: '01',
    icon: UploadCloud,
    title: 'Upload your resume',
    description: 'Drag and drop a PDF or DOCX (up to 5 MB). Text is extracted securely and temp files are immediately deleted.',
  },
  {
    step: '02',
    icon: Sparkles,
    title: 'Paste a job description',
    description: 'Our Gemini Flash engine compares your resume line-by-line to compute skill gaps, ATS score, and keywords.',
  },
  {
    step: '03',
    icon: BarChart3,
    title: 'Optimize & export',
    description: 'Rewrite weak bullets, edit parsed fields, track history, and download your report as PDF, JSON, or CSV.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#09090b]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 dark:border-white/[0.06]">
        {/* Background glow + subtle grid */}
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60 dark:opacity-30" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-brand-500/20 via-violet-500/15 to-fuchsia-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6"
            >
              <Badge variant="primary" className="mb-5 px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" />
                Powered by Google Gemini Flash
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
                Turn every resume into an{' '}
                <span className="gradient-text">interview magnet.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
                ResumeIQ parses your PDF or DOCX in seconds, scores your fit against any job
                description, uncovers missing ATS keywords, and helps recruiters rank candidates
                effortlessly.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register">
                  <Button size="lg" className="shadow-glow">
                    Analyze your resume free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Sign in
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  PDF &amp; DOCX up to 5 MB
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ATS &amp; Skill-Gap Report
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Recruiter Batch Ranking
                </span>
              </div>
            </motion.div>

            {/* Right Animated Mockup */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="lg:col-span-6"
            >
              <div className="glass-card relative overflow-hidden p-5 sm:p-7">
                {/* Window dots */}
                <div className="mb-5 flex items-center justify-between border-b border-slate-200/70 pb-3 dark:border-white/[0.08]">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    Senior Frontend Engineer • Analysis
                  </span>
                </div>

                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <ScoreGauge score={84} size={136} strokeWidth={11} label="Match" />

                  <div className="w-full flex-1 space-y-4">
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Matched Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {['React', 'TypeScript', 'Tailwind CSS', 'REST APIs', 'Git'].map((s) => (
                          <Badge key={s} variant="success">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Missing Keywords
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {['Next.js', 'GraphQL', 'Playwright'].map((s) => (
                          <Badge key={s} variant="danger">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mini section bars */}
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-5 sm:grid-cols-4 dark:border-white/[0.08]">
                  {[
                    { label: 'Summary', val: 88 },
                    { label: 'Skills', val: 92 },
                    { label: 'Experience', val: 79 },
                    { label: 'ATS Ready', val: 86 },
                  ].map((item) => (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.val}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.val}%` }}
                          transition={{ duration: 0.9, delay: 0.3 }}
                          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="primary" className="mb-3">
            <Gauge className="h-3.5 w-3.5" />
            Everything you need
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Built for job seekers and hiring teams
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            From instant JSON parsing to side-by-side candidate comparisons — every insight is
            structured, actionable, and saved to your dashboard.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feat, idx) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="glass-card group p-6 hover:-translate-y-1 hover:border-brand-300/70 dark:hover:border-brand-500/30"
            >
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white dark:bg-brand-500/15 dark:text-brand-400">
                <feat.icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {feat.description}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/70 bg-white/60 dark:border-white/[0.06] dark:bg-white/[0.01]"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              How ResumeIQ works
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Three simple steps to go from raw PDF to a tailored, ATS-ready resume.
            </p>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {steps.map((item) => (
              <div key={item.step} className="relative rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-500">
                  Step {item.step}
                </span>
                <div className="my-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500/15 to-violet-500/15 text-brand-600 dark:text-brand-400">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recruiter CTA Banner */}
      <section id="recruiter" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 via-violet-600 to-indigo-700 p-8 text-white shadow-glow sm:p-12">
          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                <Users className="h-3.5 w-3.5" />
                Recruiter Mode
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-4xl">
                Hiring? Rank 20 resumes against one JD in under a minute.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-indigo-100 sm:text-base">
                Create a recruiter account to batch-upload candidate resumes, filter by match score
                or skill, shortlist or reject in one click, compare top picks side-by-side, and
                export clean CSVs.
              </p>
            </div>
            <Link to="/register?role=recruiter">
              <Button variant="secondary" size="lg" className="shrink-0 bg-white text-brand-700 hover:bg-indigo-50">
                Start hiring smarter
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 py-10 dark:border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Resume<span className="gradient-text">IQ</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} ResumeIQ. Built with MERN &amp; Google Gemini AI.
          </p>
        </div>
      </footer>
    </div>
  );
}
