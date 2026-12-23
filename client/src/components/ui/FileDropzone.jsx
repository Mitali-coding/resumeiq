import { useRef, useState } from 'react';
import { FileText, UploadCloud, X, AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatBytes } from '../../utils/export';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXT = ['.pdf', '.docx'];

export default function FileDropzone({
  files = [],
  onFilesChange,
  multiple = false,
  maxFiles = 20,
  progress = 0,
  uploading = false,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const validateAndAdd = (incomingList) => {
    setError('');
    const incoming = Array.from(incomingList || []);
    if (!incoming.length) return;

    const valid = [];
    const errors = [];

    for (const file of incoming) {
      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      if (!ALLOWED_EXT.includes(ext)) {
        errors.push(`"${file.name}" is not a PDF or DOCX file.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        errors.push(`"${file.name}" exceeds the 5 MB limit.`);
        continue;
      }
      valid.push(file);
    }

    if (errors.length) {
      setError(errors[0]);
    }

    if (!valid.length) return;

    if (multiple) {
      const merged = [...files, ...valid].slice(0, maxFiles);
      onFilesChange(merged);
    } else {
      onFilesChange([valid[0]]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (disabled || uploading) return;
    validateAndAdd(e.dataTransfer.files);
  };

  const removeFile = (index) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => !disabled && !uploading && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled && !uploading) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all sm:p-10',
          dragging
            ? 'border-brand-500 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-500/10'
            : 'border-slate-300 bg-white/60 hover:border-brand-400 hover:bg-brand-50/30 dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-brand-500/40',
          (disabled || uploading) && 'cursor-not-allowed opacity-70'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx"
          multiple={multiple}
          onChange={(e) => {
            validateAndAdd(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/15 to-violet-500/15 text-brand-600 dark:text-brand-400">
          <UploadCloud className="h-7 w-7" />
        </div>
        <p className="text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
          {multiple
            ? 'Drop PDF or DOCX resumes here, or click to browse'
            : 'Drop your PDF or DOCX resume here, or click to browse'}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Max 5 MB per file{multiple ? ` • Up to ${maxFiles} resumes at once` : ''} • Temp files
          are automatically deleted after parsing
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Selected files list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, idx) => (
            <div
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.04]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-brand-500" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              {!uploading && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(idx);
                  }}
                  aria-label={`Remove ${file.name}`}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Progress bar */}
      {uploading && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-brand-600 dark:text-brand-400">
              {progress < 100 ? 'Uploading file...' : 'Parsing & analyzing with Gemini AI...'}
            </span>
            <span className="text-slate-500 dark:text-slate-400">{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-all duration-300"
              style={{ width: `${Math.max(progress, 8)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
