export const CV_SCAN_STAGES = [
  { label: 'Uploading CV', icon: 'fa-cloud-arrow-up' },
  { label: 'Running analysis', icon: 'fa-wand-magic-sparkles' },
  { label: 'Saving result', icon: 'fa-circle-check' },
];

export function unwrapAnalysisPayload(data) {
  return data?.data || data?.result || data?.analysis || data?.cv_analysis || data || {};
}

const toList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\n|;\s+|,\s+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const numberOrNull = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const clampScore = (value) => {
  const score = numberOrNull(value);
  if (score === null) return null;
  return Math.max(0, Math.min(100, Math.round(score)));
};

const fileNameFromPath = (value) => {
  const path = String(value || '');
  return path.split(/[\\/]/).pop() || 'Uploaded CV';
};

export function scoreBand(score) {
  if (score === null) return { label: 'Not scored', tone: 'warning' };
  if (score >= 85) return { label: 'Excellent', tone: 'success' };
  if (score >= 70) return { label: 'Good', tone: 'primary' };
  if (score >= 55) return { label: 'Needs Review', tone: 'warning' };
  return { label: 'Needs Work', tone: 'danger' };
}

export function normalizeBackendAnalysis(analysis = {}, context = {}) {
  const upload = analysis.cv_upload || {};
  const fileUrl =
    context.fileUrl ||
    upload.file ||
    upload.file_url ||
    upload.url ||
    analysis.file ||
    analysis.file_url ||
    analysis.resume ||
    analysis.resume_url ||
    analysis.cv_file ||
    analysis.cv_file_url ||
    '';
  const score = clampScore(
    analysis.cv_score ??
      analysis.cvScore ??
      analysis.cv_match_score ??
      analysis.cvMatchScore ??
      analysis.match_score ??
      analysis.matchScore ??
      analysis.score,
  );
  const band = scoreBand(score);
  const uploadId = upload.id || analysis.cv_upload_id || context.uploadId || '';
  const jobId = upload.job || analysis.job || context.jobId || '';

  return {
    id: analysis.id || context.analysisId || uploadId,
    uploadId,
    jobId,
    fileName: context.fileName || fileNameFromPath(fileUrl),
    fileUrl,
    uploadedAt: upload.uploaded_at || '',
    role: context.role || (jobId ? `Job #${jobId}` : 'Applied job'),
    score,
    band,
    rank: numberOrNull(analysis.rank),
    skills: toList(analysis.extracted_skills || analysis.extractedSkills),
    experience: analysis.extracted_experience || '',
    summary: analysis.ai_summary || analysis.aiSummary || '',
    strengths: toList(analysis.strengths),
    weaknesses: toList(analysis.weaknesses),
    raw: analysis,
  };
}
