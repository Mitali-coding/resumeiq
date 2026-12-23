import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  Gauge,
  Plus,
  Search,
  Sparkles,
  Trash2,
  ArrowUpRight,
  Clock,
  BarChart3,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Skeleton from '../components/ui/Skeleton';
import Modal from '../components/ui/Modal';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async (query = '') => {
    try {
      const [dashRes, resumesRes] = await Promise.all([
        api.get('/ai/dashboard'),
        api.get('/resumes', { params: query ? { search: query } : {} }),
      ]);
      setStats(dashRes.data.stats);
      setRecentAnalyses(dashRes.data.recentAnalyses || []);
      setResumes(resumesRes.data.resumes || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!loading) {
        api
          .get('/resumes', { params: search ? { search } : {} })
          .then((res) => setResumes(res.data.resumes || []))
          .catch(() => {});
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search, loading]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/resumes/${deleteTarget._id}`);
      toast.success('Resume deleted.');
      setDeleteTarget(null);
      loadData(search);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const scoreVariant = (score) => {
    if (score >= 75) return 'success';
    if (score >= 50) return 'warning';
    return 'danger';
  };

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Track your uploaded resumes, match scores, and AI insights"
      actions={
        <Link to="/upload">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Upload Resume</span>
          </Button>
        </Link>
      }
    >
      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)
        ) : (
          <>
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Resumes Uploaded
                </p>
                <FileText className="h-4 w-4 text-brand-500" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                {stats?.totalResumes ?? 0}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Job Analyses
                </p>
                <BarChart3 className="h-4 w-4 text-violet-500" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                {stats?.totalAnalyses ?? 0}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Average Score
                </p>
                <Gauge className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                {stats?.averageScore ?? 0}%
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Top Skills
                </p>
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {stats?.topSkills?.length ? (
                  stats.topSkills.slice(0, 3).map((s) => (
                    <Badge key={s.name} variant="primary">
                      {s.name}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-slate-400">No skills yet</span>
                )}
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Main Grid */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Resumes Library */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Your Resumes</h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, skill, role..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : resumes.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <FileText className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {search ? 'No matching resumes found' : 'No resumes uploaded yet'}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {search
                  ? 'Try searching with a different keyword or skill.'
                  : 'Upload your first PDF or DOCX resume to unlock AI parsing, match scores, and ATS audits.'}
              </p>
              {!search && (
                <Link to="/upload" className="mt-5">
                  <Button>
                    <Plus className="h-4 w-4" />
                    Upload your first resume
                  </Button>
                </Link>
              )}
            </Card>
          ) : (
            <div className="space-y-3">
              {resumes.map((resume, idx) => {
                const latest = resume.analyses?.[0];
                return (
                  <motion.div
                    key={resume._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                  >
                    <Card hover className="p-5">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/resumes/${resume._id}`}
                              className="truncate text-base font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                            >
                              {resume.parsedData?.name || resume.fileName}
                            </Link>
                            <Badge>{resume.fileType?.toUpperCase()}</Badge>
                            {latest && (
                              <Badge variant={scoreVariant(latest.matchScore)}>
                                {latest.matchScore}% match
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            {resume.fileName} • {(resume.analyses || []).length} analyses •{' '}
                            {new Date(resume.createdAt).toLocaleDateString()}
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {(resume.parsedData?.skills || []).slice(0, 5).map((skill) => (
                              <Badge key={skill} variant="default">
                                {skill}
                              </Badge>
                            ))}
                            {(resume.parsedData?.skills?.length || 0) > 5 && (
                              <span className="self-center text-xs text-slate-400">
                                +{resume.parsedData.skills.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Link to={`/resumes/${resume._id}`}>
                            <Button variant="outline" size="sm">
                              Open
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(resume)}
                            aria-label="Delete resume"
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Analyses */}
        <div>
          <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
            Recent Analyses
          </h2>
          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : recentAnalyses.length === 0 ? (
            <Card className="py-10 text-center">
              <Clock className="mx-auto mb-2 h-6 w-6 text-slate-400" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No job analyses yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Open a resume and paste a job description to run your first match.
              </p>
            </Card>
          ) : (
            <Card className="divide-y divide-slate-100 p-0 dark:divide-white/[0.06]">
              {recentAnalyses.map((item) => (
                <Link
                  key={item._id}
                  to={`/resumes/${item.resumeId}`}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {item.jobTitle}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.resumeName} • {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={scoreVariant(item.matchScore)}>{item.matchScore}%</Badge>
                </Link>
              ))}
            </Card>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete resume?"
        description={`This will permanently remove "${deleteTarget?.fileName}" and all its analyses.`}
      >
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>
            Delete permanently
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
