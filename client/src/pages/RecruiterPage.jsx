import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  Download,
  Search,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { downloadRawCSV } from '../utils/export';
import DashboardLayout from '../components/layout/DashboardLayout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import FileDropzone from '../components/ui/FileDropzone';
import Modal from '../components/ui/Modal';
import ScoreGauge from '../components/ui/ScoreGauge';
import Skeleton from '../components/ui/Skeleton';

export default function RecruiterPage() {
  const [files, setFiles] = useState([]);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [ranking, setRanking] = useState(false);
  const [progress, setProgress] = useState(0);

  const [candidates, setCandidates] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [batchId, setBatchId] = useState('');
  const [minScore, setMinScore] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Compare mode
  const [selectedIds, setSelectedIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const loadCandidates = useCallback(async () => {
    try {
      const { data } = await api.get('/recruiter/candidates', {
        params: {
          batchId: batchId || undefined,
          minScore: minScore || undefined,
          skill: skillFilter || undefined,
          status: statusFilter || undefined,
          search: search || undefined,
        },
      });
      setCandidates(data.candidates || []);
      setBatches(data.batches || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [batchId, minScore, skillFilter, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(loadCandidates, 250);
    return () => clearTimeout(timer);
  }, [loadCandidates]);

  const handleRank = async (e) => {
    e.preventDefault();
    if (!files.length) {
      toast.error('Upload at least one resume to rank.');
      return;
    }
    if (jobDescription.trim().length < 30) {
      toast.error('Job description must be at least 30 characters.');
      return;
    }

    const formData = new FormData();
    files.forEach((f) => formData.append('resumes', f));
    formData.append('jobTitle', jobTitle.trim() || 'Open Position');
    formData.append('jobDescription', jobDescription.trim());

    setRanking(true);
    setProgress(0);

    try {
      const { data } = await api.post('/recruiter/rank', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) setProgress(Math.round((evt.loaded * 100) / evt.total));
        },
      });
      toast.success(data.message);
      setFiles([]);
      setBatchId(data.batchId);
      loadCandidates();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRanking(false);
      setProgress(0);
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await api.patch(`/recruiter/candidates/${id}/status`, { status });
      setCandidates((prev) =>
        prev.map((c) =>
          c._id === id ? { ...c, recruiterMeta: { ...c.recruiterMeta, status } } : c
        )
      );
      toast.success(`Marked as ${status}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/recruiter/candidates/${id}`);
      setCandidates((prev) => prev.filter((c) => c._id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      toast.success('Candidate removed.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExportCSV = async () => {
    try {
      const { data } = await api.get('/recruiter/export', {
        params: { batchId: batchId || undefined, status: statusFilter || undefined },
        responseType: 'text',
      });
      downloadRawCSV(data, 'resumeiq-ranked-candidates.csv');
      toast.success('CSV exported!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparePair = candidates.filter((c) => selectedIds.includes(c._id));

  const statusBadge = (status) => {
    if (status === 'shortlisted') return 'success';
    if (status === 'rejected') return 'danger';
    return 'default';
  };

  return (
    <DashboardLayout
      title="Recruiter Mode"
      subtitle="Batch-rank multiple resumes against one job description"
      actions={
        <div className="flex items-center gap-2">
          {selectedIds.length === 2 && (
            <Button size="sm" variant="secondary" onClick={() => setCompareOpen(true)}>
              <Columns2 className="h-4 w-4" />
              Compare (2)
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={handleExportCSV}>
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
        </div>
      }
    >
      {/* Batch Upload Card */}
      <Card className="mb-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <Sparkles className="h-4 w-4 text-brand-500" />
          New Candidate Ranking Batch
        </h2>
        <form onSubmit={handleRank} className="space-y-4">
          <Input
            label="Job Title"
            placeholder="e.g., Senior React Engineer"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Job Description
            </label>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description to score all uploaded candidates against..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              required
            />
          </div>

          <FileDropzone
            files={files}
            onFilesChange={setFiles}
            multiple
            maxFiles={20}
            uploading={ranking}
            progress={progress}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={ranking} disabled={!files.length}>
              <Users className="h-4 w-4" />
              {ranking ? 'Ranking candidates...' : `Rank ${files.length || ''} Resumes`}
            </Button>
          </div>
        </form>
      </Card>

      {/* Filters */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
          />
        </div>

        <select
          value={batchId}
          onChange={(e) => setBatchId(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-[#111115] dark:text-white"
        >
          <option value="">All Job Batches</option>
          {batches.map((b) => (
            <option key={b.batchId} value={b.batchId}>
              {b.jobTitle} ({b.count})
            </option>
          ))}
        </select>

        <input
          type="number"
          min="0"
          max="100"
          placeholder="Min score (0-100)"
          value={minScore}
          onChange={(e) => setMinScore(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
        />

        <input
          type="text"
          placeholder="Filter by skill..."
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-[#111115] dark:text-white"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Ranked Table */}
      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="space-y-3 p-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : candidates.length === 0 ? (
          <div className="py-14 text-center">
            <Users className="mx-auto mb-3 h-8 w-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No ranked candidates yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Upload multiple resumes above with a job description to build your leaderboard.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Compare</th>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Top Skills</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {candidates.map((cand, idx) => {
                  const meta = cand.recruiterMeta || {};
                  const checked = selectedIds.includes(cand._id);
                  return (
                    <tr
                      key={cand._id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(cand._id)}
                          aria-label={`Select ${cand.parsedData?.name || cand.fileName} to compare`}
                          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        />
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-500">#{idx + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {cand.parsedData?.name || cand.fileName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {cand.parsedData?.email || meta.jobTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            meta.matchScore >= 75
                              ? 'success'
                              : meta.matchScore >= 50
                              ? 'warning'
                              : 'danger'
                          }
                        >
                          {meta.matchScore ?? 0}%
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex max-w-xs flex-wrap gap-1">
                          {(meta.matchedSkills || []).slice(0, 3).map((s) => (
                            <Badge key={s} variant="success">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusBadge(meta.status)} className="capitalize">
                          {meta.status || 'pending'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleStatus(cand._id, 'shortlisted')}
                            title="Shortlist"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/10"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatus(cand._id, 'rejected')}
                            title="Reject"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cand._id)}
                            title="Delete"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-white/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Side-by-side Compare Modal */}
      <Modal
        isOpen={compareOpen && comparePair.length === 2}
        onClose={() => setCompareOpen(false)}
        title="Side-by-Side Candidate Comparison"
        maxWidth="max-w-4xl"
      >
        <div className="grid gap-6 md:grid-cols-2">
          {comparePair.map((cand) => {
            const meta = cand.recruiterMeta || {};
            return (
              <div
                key={cand._id}
                className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="mb-4 text-center">
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                    {cand.parsedData?.name || cand.fileName}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {cand.parsedData?.email || 'No email'}
                  </p>
                  <div className="mt-4">
                    <ScoreGauge score={meta.matchScore || 0} size={120} strokeWidth={10} />
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Matched Skills
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {(meta.matchedSkills || []).map((s) => (
                        <Badge key={s} variant="success">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Missing Skills
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {(meta.missingSkills || []).map((s) => (
                        <Badge key={s} variant="danger">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {meta.summaryNote && (
                    <p className="border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:text-slate-400">
                      {meta.summaryNote}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </DashboardLayout>
  );
}
