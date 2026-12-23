import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  Sparkles,
  Target,
  Edit3,
  Save,
  AlertTriangle,
  Info,
  XCircle,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../services/api';
import { downloadResumeCSV, downloadResumeJSON } from '../utils/export';
import DashboardLayout from '../components/layout/DashboardLayout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import ScoreGauge from '../components/ui/ScoreGauge';
import Skeleton from '../components/ui/Skeleton';
import { cn } from '../utils/cn';

const tabs = [
  { id: 'match', label: 'Match & Insights', icon: Target },
  { id: 'ats', label: 'ATS Audit', icon: ShieldCheck },
  { id: 'edit', label: 'Parsed Data', icon: Edit3 },
];

export default function ResumeDetailPage() {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('match');
  const [selectedAnalysisIdx, setSelectedAnalysisIdx] = useState(0);
  const [openSuggestion, setOpenSuggestion] = useState(0);

  // Job match form state
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  // ATS check state
  const [atsLoading, setAtsLoading] = useState(false);

  // Edit parsed data state
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadResume = useCallback(async () => {
    try {
      const { data } = await api.get(`/resumes/${id}`);
      setResume(data.resume);
      const p = data.resume.parsedData || {};
      setEditForm({
        name: p.name || '',
        email: p.email || '',
        phone: p.phone || '',
        location: p.location || '',
        summary: p.summary || '',
        skillsText: (p.skills || []).join(', '),
        linksText: (p.links || []).join(', '),
        certificationsText: (p.certifications || []).join(', '),
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadResume();
  }, [loadResume]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (jobDescription.trim().length < 30) {
      toast.error('Please paste a job description of at least 30 characters.');
      return;
    }
    setAnalyzing(true);
    try {
      const { data } = await api.post(`/resumes/${id}/analyze`, {
        jobTitle: jobTitle.trim() || 'Target Role',
        jobDescription,
      });
      setResume((prev) => ({
        ...prev,
        analyses: [data.analysis, ...(prev.analyses || [])],
      }));
      setSelectedAnalysisIdx(0);
      setOpenSuggestion(0);
      toast.success('Job match analysis ready!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAtsCheck = async () => {
    setAtsLoading(true);
    try {
      const { data } = await api.post(`/resumes/${id}/ats-check`, {
        jobDescription: jobDescription.trim(),
      });
      setResume((prev) => ({ ...prev, atsReport: data.atsReport }));
      toast.success('ATS audit completed!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAtsLoading(false);
    }
  };

  const handleSaveParsed = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const splitList = (str) =>
        str
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const payload = {
        parsedData: {
          ...resume.parsedData,
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone,
          location: editForm.location,
          summary: editForm.summary,
          skills: splitList(editForm.skillsText),
          links: splitList(editForm.linksText),
          certifications: splitList(editForm.certificationsText),
        },
      };

      const { data } = await api.put(`/resumes/${id}`, payload);
      setResume(data.resume);
      toast.success('Parsed resume updated!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Loading resume...">
        <div className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!resume) {
    return (
      <DashboardLayout title="Resume not found">
        <Card className="py-12 text-center">
          <p className="text-slate-600 dark:text-slate-400">
            This resume does not exist or you don&apos;t have access to it.
          </p>
          <Link to="/dashboard" className="mt-4 inline-block">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </Card>
      </DashboardLayout>
    );
  }

  const activeAnalysis = resume.analyses?.[selectedAnalysisIdx] || null;
  const radarData = activeAnalysis?.sectionScores
    ? [
        { section: 'Summary', score: activeAnalysis.sectionScores.summary || 0 },
        { section: 'Skills', score: activeAnalysis.sectionScores.skills || 0 },
        { section: 'Experience', score: activeAnalysis.sectionScores.experience || 0 },
        { section: 'Education', score: activeAnalysis.sectionScores.education || 0 },
        { section: 'Projects', score: activeAnalysis.sectionScores.projects || 0 },
      ]
    : [];

  const severityMeta = {
    critical: { icon: XCircle, badge: 'danger', color: 'text-rose-500' },
    warning: { icon: AlertTriangle, badge: 'warning', color: 'text-amber-500' },
    info: { icon: Info, badge: 'info', color: 'text-sky-500' },
  };

  return (
    <DashboardLayout
      title={resume.parsedData?.name || resume.fileName}
      subtitle={`${resume.fileName} • ${(resume.parsedData?.skills || []).length} skills detected`}
      actions={
        <div className="no-print flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadResumeJSON(resume)}
            title="Download JSON"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">JSON</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadResumeCSV(resume)}
            title="Download CSV"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="hidden md:inline">CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            title="Print PDF Report"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden md:inline">PDF</span>
          </Button>
        </div>
      }
    >
      {/* Back link + Tabs */}
      <div className="no-print mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/[0.03]">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm',
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MATCH & INSIGHTS */}
      {activeTab === 'match' && (
        <div className="space-y-6">
          {/* Analyze Form */}
          <Card className="no-print">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-brand-500" />
              Run Job Match Analysis
            </h2>
            <form onSubmit={handleAnalyze} className="space-y-4">
              <Input
                label="Target Job Title"
                placeholder="e.g., MERN Stack Developer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Job Description
                </label>
                <textarea
                  rows={4}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job description here..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  required
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" loading={analyzing}>
                  <Target className="h-4 w-4" />
                  {analyzing ? 'Analyzing with Gemini...' : 'Analyze Match'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Analysis History Picker */}
          {resume.analyses?.length > 1 && (
            <div className="no-print flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Past Analyses:
              </span>
              {resume.analyses.map((a, idx) => (
                <button
                  key={a._id || idx}
                  type="button"
                  onClick={() => setSelectedAnalysisIdx(idx)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition',
                    selectedAnalysisIdx === idx
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-400'
                  )}
                >
                  {a.jobTitle} ({a.matchScore}%)
                </button>
              ))}
            </div>
          )}

          {/* Results View */}
          {activeAnalysis ? (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Score & Summary */}
              <Card className="flex flex-col items-center justify-center text-center lg:col-span-4">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {activeAnalysis.jobTitle}
                </h3>
                <ScoreGauge score={activeAnalysis.matchScore} size={160} strokeWidth={13} />
                {activeAnalysis.overallFeedback && (
                  <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {activeAnalysis.overallFeedback}
                  </p>
                )}
              </Card>

              {/* Radar Chart */}
              <Card className="lg:col-span-8">
                <h3 className="mb-2 text-base font-bold text-slate-900 dark:text-white">
                  Resume Strength Report
                </h3>
                <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                  Section-wise score breakdown (0–100)
                </p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="rgba(148,163,184,0.25)" />
                      <PolarAngleAxis
                        dataKey="section"
                        tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
                      />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid rgba(148,163,184,0.2)',
                          background: '#0f172a',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                      />
                      <Radar
                        name="Score"
                        dataKey="score"
                        stroke="#6366f1"
                        fill="#6366f1"
                        fillOpacity={0.3}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Skills Gap */}
              <Card className="lg:col-span-6">
                <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                  Matched Skills ({activeAnalysis.matchedSkills?.length || 0})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {activeAnalysis.matchedSkills?.length ? (
                    activeAnalysis.matchedSkills.map((skill) => (
                      <Badge key={skill} variant="success">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-slate-400">No direct matches detected.</p>
                  )}
                </div>
              </Card>

              <Card className="lg:col-span-6">
                <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                  Missing Skills ({activeAnalysis.missingSkills?.length || 0})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {activeAnalysis.missingSkills?.length ? (
                    activeAnalysis.missingSkills.map((skill) => (
                      <Badge key={skill} variant="danger">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-emerald-500">Great! No critical gaps found.</p>
                  )}
                </div>
              </Card>

              {/* Keyword Suggestions */}
              {activeAnalysis.keywordSuggestions?.length > 0 && (
                <Card className="lg:col-span-12">
                  <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                    Recommended ATS Keywords
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeAnalysis.keywordSuggestions.map((kw) => (
                      <Badge key={kw} variant="primary">
                        + {kw}
                      </Badge>
                    ))}
                  </div>
                </Card>
              )}

              {/* Expandable Suggestions */}
              <Card className="lg:col-span-12">
                <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
                  Improvement Suggestions
                </h3>
                <div className="space-y-2.5">
                  {(activeAnalysis.suggestions || []).map((sug, idx) => {
                    const isOpen = openSuggestion === idx;
                    const priorityVariant =
                      sug.priority === 'high'
                        ? 'danger'
                        : sug.priority === 'low'
                        ? 'info'
                        : 'warning';
                    return (
                      <div
                        key={idx}
                        className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenSuggestion(isOpen ? -1 : idx)}
                          className="flex w-full items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 text-left transition hover:bg-slate-100/70 dark:bg-white/[0.03] dark:hover:bg-white/[0.05]"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                              {sug.title}
                            </span>
                            <Badge variant={priorityVariant}>{sug.priority}</Badge>
                          </div>
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 shrink-0 text-slate-400 transition-transform',
                              isOpen && 'rotate-180'
                            )}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18 }}
                              className="overflow-hidden"
                            >
                              <p className="px-4 py-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {sug.description}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          ) : (
            <Card className="py-12 text-center">
              <Target className="mx-auto mb-3 h-8 w-8 text-slate-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                No match analysis yet
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Paste a job description above to generate your match score, skill gap, and radar
                chart.
              </p>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: ATS AUDIT */}
      {activeTab === 'ats' && (
        <div className="space-y-6">
          <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                ATS-Friendliness Audit
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Detect missing sections, unquantified bullets, length issues, and weak keywords.
              </p>
            </div>
            <Button onClick={handleAtsCheck} loading={atsLoading}>
              <ShieldCheck className="h-4 w-4" />
              {resume.atsReport ? 'Re-run ATS Check' : 'Run ATS Check'}
            </Button>
          </Card>

          {resume.atsReport ? (
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="flex flex-col items-center justify-center text-center lg:col-span-4">
                <ScoreGauge score={resume.atsReport.score} label="ATS Score" size={160} />
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                  {resume.atsReport.summary}
                </p>
                {resume.atsReport.checkedAt && (
                  <p className="mt-2 text-xs text-slate-400">
                    Checked {new Date(resume.atsReport.checkedAt).toLocaleString()}
                  </p>
                )}
              </Card>

              <Card className="lg:col-span-8">
                <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
                  Issues Found ({resume.atsReport.issues?.length || 0})
                </h3>
                <div className="space-y-3">
                  {(resume.atsReport.issues || []).map((issue, idx) => {
                    const meta = severityMeta[issue.severity] || severityMeta.warning;
                    const Icon = meta.icon;
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 p-4 dark:border-white/10"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          <Icon className={cn('h-4 w-4', meta.color)} />
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {issue.category}
                          </span>
                          <Badge variant={meta.badge}>{issue.severity}</Badge>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {issue.message}
                        </p>
                        {issue.fix && (
                          <p className="mt-2 text-xs font-medium text-brand-600 dark:text-brand-400">
                            Fix: {issue.fix}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          ) : (
            <Card className="py-12 text-center">
              <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-slate-400" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Click &ldquo;Run ATS Check&rdquo; to audit this resume for Applicant Tracking
                Systems.
              </p>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: PARSED DATA EDITOR */}
      {activeTab === 'edit' && editForm && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={handleSaveParsed} className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Parsed Resume Fields
                </h2>
                <Button type="submit" size="sm" loading={saving}>
                  <Save className="h-4 w-4" />
                  Save Changes
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
                <Input
                  label="Email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
                <Input
                  label="Phone"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
                <Input
                  label="Location"
                  value={editForm.location}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Professional Summary
                </label>
                <textarea
                  rows={3}
                  value={editForm.summary}
                  onChange={(e) => setEditForm({ ...editForm, summary: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                />
              </div>

              <Input
                label="Skills (comma-separated)"
                value={editForm.skillsText}
                onChange={(e) => setEditForm({ ...editForm, skillsText: e.target.value })}
              />
              <Input
                label="Links (comma-separated URLs)"
                value={editForm.linksText}
                onChange={(e) => setEditForm({ ...editForm, linksText: e.target.value })}
              />
              <Input
                label="Certifications (comma-separated)"
                value={editForm.certificationsText}
                onChange={(e) =>
                  setEditForm({ ...editForm, certificationsText: e.target.value })
                }
              />
            </form>
          </Card>

          {/* Parsed Experience & Education Preview */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                Experience ({resume.parsedData?.experience?.length || 0})
              </h3>
              <div className="space-y-4">
                {(resume.parsedData?.experience || []).map((exp, idx) => (
                  <div
                    key={idx}
                    className="border-l-2 border-brand-500 pl-3.5"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {exp.role || 'Role'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {exp.company} • {exp.startDate} – {exp.endDate || 'Present'}
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                      {(exp.highlights || []).map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
                {!resume.parsedData?.experience?.length && (
                  <p className="text-sm text-slate-400">No experience extracted.</p>
                )}
              </div>
            </Card>

            <Card>
              <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                Education ({resume.parsedData?.education?.length || 0})
              </h3>
              <div className="space-y-3">
                {(resume.parsedData?.education || []).map((edu, idx) => (
                  <div key={idx} className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {edu.degree} {edu.field && `in ${edu.field}`}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {edu.institution} • {edu.startDate} – {edu.endDate}
                      {edu.gpa ? ` • GPA: ${edu.gpa}` : ''}
                    </p>
                  </div>
                ))}
                {!resume.parsedData?.education?.length && (
                  <p className="text-sm text-slate-400">No education extracted.</p>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
