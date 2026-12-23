/**
 * Triggers a browser file download from raw text content.
 */
const downloadBlob = (content, filename, mimeType) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const safeName = (name = 'resume') =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'resume';

const csvEscape = (value) => {
  const str = String(value ?? '');
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

/**
 * Downloads parsed resume data as formatted JSON.
 */
export function downloadResumeJSON(resume) {
  const payload = {
    fileName: resume.fileName,
    parsedData: resume.parsedData,
    latestAnalysis: resume.analyses?.[0] || null,
    atsReport: resume.atsReport || null,
    exportedAt: new Date().toISOString(),
  };
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `${safeName(resume.parsedData?.name || resume.fileName)}-parsed.json`,
    'application/json'
  );
}

/**
 * Downloads key parsed resume fields as CSV.
 */
export function downloadResumeCSV(resume) {
  const p = resume.parsedData || {};
  const rows = [
    ['Field', 'Value'],
    ['File Name', resume.fileName],
    ['Name', p.name || ''],
    ['Email', p.email || ''],
    ['Phone', p.phone || ''],
    ['Location', p.location || ''],
    ['Links', (p.links || []).join('; ')],
    ['Summary', p.summary || ''],
    ['Skills', (p.skills || []).join('; ')],
    ['Certifications', (p.certifications || []).join('; ')],
    [
      'Experience',
      (p.experience || []).map((e) => `${e.role} @ ${e.company} (${e.startDate}-${e.endDate})`).join(' | '),
    ],
    [
      'Education',
      (p.education || []).map((e) => `${e.degree} ${e.field} - ${e.institution}`).join(' | '),
    ],
  ];
  const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
  downloadBlob(
    csv,
    `${safeName(p.name || resume.fileName)}-parsed.csv`,
    'text/csv;charset=utf-8;'
  );
}

/**
 * Exports a Blob returned from the backend CSV endpoint.
 */
export function downloadRawCSV(csvText, filename = 'resumeiq-candidates.csv') {
  downloadBlob(csvText, filename, 'text/csv;charset=utf-8;');
}

/**
 * Formats bytes into readable KB/MB labels.
 */
export function formatBytes(bytes = 0) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
