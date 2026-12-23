import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import FileDropzone from '../components/ui/FileDropzone';

export default function UploadPage() {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleUpload = async () => {
    if (!files.length) {
      toast.error('Please select a PDF or DOCX resume first.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', files[0]);

    setUploading(true);
    setProgress(0);

    try {
      const { data } = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      toast.success('Resume parsed successfully!');
      navigate(`/resumes/${data.resume._id}`);
    } catch (err) {
      toast.error(err.message);
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardLayout
      title="Upload Resume"
      subtitle="Extract structured data from PDF or DOCX using Gemini AI"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-2xl"
      >
        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Add a new resume
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              We&apos;ll extract your contact info, skills, experience, projects, education, and
              certifications into an editable profile.
            </p>
          </div>

          <FileDropzone
            files={files}
            onFilesChange={setFiles}
            uploading={uploading}
            progress={progress}
          />

          <div className="mt-6 flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Original file deleted immediately after extraction
            </span>
            <Button
              size="lg"
              loading={uploading}
              disabled={!files.length}
              onClick={handleUpload}
            >
              <Sparkles className="h-4 w-4" />
              {uploading ? 'Parsing resume...' : 'Upload & Parse'}
              {!uploading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
