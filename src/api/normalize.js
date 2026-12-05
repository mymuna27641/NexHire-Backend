// Maps backend (NexHire / Django REST) payloads to the UI shapes the pages use,
// and back. Field access is defensive because the API serializers expose a few
// fields under different names depending on the endpoint.

/* ----------------------------- status maps ------------------------------ */

// Job lifecycle: backend (active/closed/draft/...) <-> UI (Open/Reviewing/Closed/Draft)
const JOB_STATUS_TO_UI = {
  active: 'Open',
  open: 'Open',
  published: 'Open',
  reviewing: 'Reviewing',
  paused: 'Reviewing',
  draft: 'Draft',
  closed: 'Closed',
  expired: 'Closed',
  archived: 'Closed',
}
export const JOB_STATUS_TO_API = {
  Open: 'active',
  Reviewing: 'active',
  Draft: 'draft',
  Closed: 'closed',
}

// Application status: backend (applied/reviewing/shortlisted/rejected/...) <-> UI
const APP_STATUS_TO_UI = {
  applied: 'New',
  pending: 'New',
  submitted: 'New',
  reviewing: 'Under Review',
  under_review: 'Under Review',
  in_review: 'Under Review',
  shortlisted: 'Shortlisted',
  accepted: 'Shortlisted',
  hired: 'Hired',
  rejected: 'Rejected',
  declined: 'Rejected',
}
export const APP_STATUS_TO_API = {
  New: 'applied',
  'Under Review': 'reviewing',
  Shortlisted: 'shortlisted',
  Hired: 'hired',
  Rejected: 'rejected',
}

const EMPLOYMENT_TO_UI = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  freelance: 'Contract',
  temporary: 'Contract',
}
export const EMPLOYMENT_TO_API = {
  'Full-time': 'full_time',
  'Part-time': 'part_time',
  Contract: 'contract',
  Internship: 'internship',
}

const EXPERIENCE_LEVEL_TO_API = {
  entry: 'entry',
  junior: 'entry',
  mid: 'mid',
  senior: 'senior',
  lead: 'lead',
}

const norm = (s) => String(s ?? '').toLowerCase().trim()
const titleCase = (s) =>
  String(s ?? '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

export const jobStatusToUi = (s) => JOB_STATUS_TO_UI[norm(s)] || titleCase(s) || 'Open'
export const appStatusToUi = (s) => APP_STATUS_TO_UI[norm(s)] || titleCase(s) || 'New'
const employmentToUi = (s) => EMPLOYMENT_TO_UI[norm(s)] || titleCase(s) || 'Full-time'

/* ------------------------------- helpers -------------------------------- */

const ICONS = ['💻', '🎨', '📊', '⚙️', '🚀', '🧪', '📦', '📣', '👥', '🧭']
const TONES = ['violet', 'blue', 'green', 'amber', 'red']

function hash(str = '') {
  let h = 0
  for (let i = 0; i < String(str).length; i++) h = (h << 5) - h + String(str).charCodeAt(i)
  return Math.abs(h)
}

export function relativeTime(value) {
  if (!value) return '—'
  const then = new Date(value).getTime()
  if (Number.isNaN(then)) return '—'
  const diff = Date.now() - then
  const day = 86_400_000
  if (diff < 0) return 'Just now'
  if (diff < 3_600_000) return 'Just now'
  if (diff < day) return `${Math.floor(diff / 3_600_000)}h ago`
  const days = Math.floor(diff / day)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`
  return `${Math.floor(days / 30)} month${days < 60 ? '' : 's'} ago`
}

export function shortDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const num = (...vals) => {
  for (const v of vals) {
    if (v === 0) return 0
    if (v !== undefined && v !== null && v !== '' && !Number.isNaN(Number(v))) return Math.round(Number(v))
  }
  return 0
}

const optionalNum = (...vals) => {
  for (const value of vals) {
    if (value === 0) return 0
    if (
      value !== undefined &&
      value !== null &&
      value !== '' &&
      !Number.isNaN(Number(value))
    ) {
      return Math.round(Number(value))
    }
  }
  return null
}

/* ------------------------------ job mappers ----------------------------- */

export function normalizeJob(job = {}) {
  const title = job.title || job.name || 'Untitled role'
  const seed = String(job.id ?? title)
  return {
    id: job.id ?? job.pk ?? hash(seed),
    title,
    dept: job.department || job.company_name || job.company || 'General',
    type: employmentToUi(job.employment_type || job.type),
    location: job.location || job.job_location || 'Not specified',
    applicants: num(job.application_count, job.applicants_count, job.applicant_count, job.applications_count, job.total_applicants, job.applicants),
    ranked: num(job.ranked_count, job.ranked_applicants, job.ranked),
    status: jobStatusToUi(job.status),
    posted: relativeTime(job.created_at || job.posted_at || job.created),
    icon: ICONS[hash(seed) % ICONS.length],
    tone: TONES[hash(seed) % TONES.length],
    // keep the raw record so edits/PATCH can merge without losing fields
    _raw: job,
  }
}

// UI create-form  ->  POST /jobs/ payload
export function toJobPayload(form = {}) {
  const skills = Array.isArray(form.skills)
    ? form.skills
    : String(form.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

  const payload = {
    title: form.title?.trim(),
    description: form.description?.trim() || '',
    requirements: form.requirements?.trim() || '',
    responsibilities: form.responsibilities?.trim() || '',
    skills,
    experience_level: EXPERIENCE_LEVEL_TO_API[norm(form.experience_level)] || 'mid',
    employment_type: EMPLOYMENT_TO_API[String(form.type || '').trim()] || 'full_time',
    location: form.location?.trim() || '',
    salary_currency: form.salary_currency?.trim() || 'USD',
    company_name: form.company_name?.trim() || '',
    status: JOB_STATUS_TO_API[String(form.status || '').trim()] || 'active',
  }
  if (form.salary_min !== '' && form.salary_min != null) payload.salary_min = Number(form.salary_min)
  if (form.salary_max !== '' && form.salary_max != null) payload.salary_max = Number(form.salary_max)
  if (form.deadline) payload.deadline = form.deadline
  return payload
}

/* -------------------------- application mappers ------------------------- */

function pickName(app) {
  const applicant = app.applicant || app.candidate || app.user || {}
  const user = applicant.user || {}
  return (
    app.applicant_name ||
    app.candidate_name ||
    applicant.full_name ||
    applicant.name ||
    user.full_name ||
    user.name ||
    app.full_name ||
    'Unknown applicant'
  )
}

function pickEmail(app) {
  const applicant = app.applicant || app.candidate || app.user || {}
  const user = applicant.user || {}
  return (
    app.applicant_email ||
    applicant.email ||
    user.email ||
    app.email ||
    ''
  )
}

function pickJobTitle(app) {
  if (typeof app.job === 'object' && app.job) return app.job.title || app.job.name
  return app.job_title || app.job_name || (app.job != null ? `Job #${app.job}` : '—')
}

export function normalizeApplication(app = {}) {
  const jobObj = typeof app.job === 'object' ? app.job : null
  const combinedScore = optionalNum(app.combined_score, app.combinedScore, app.overall_score, app.ai_score, app.match_score, app.score)
  const cvScore = optionalNum(app.cv_score, app.cvScore, app.cv_match_score)
  const iqScore = optionalNum(app.iq_score, app.iqScore, app.iq_test_score)
  const finalRank = optionalNum(app.final_rank, app.finalRank, app.rank)
  return {
    id: app.id ?? app.pk,
    name: pickName(app),
    email: pickEmail(app),
    job: pickJobTitle(app),
    jobId: jobObj?.id ?? (typeof app.job === 'number' ? app.job : app.job_id ?? null),
    applied: shortDate(app.created_at || app.applied_at || app.created),
    status: appStatusToUi(app.status),
    score: combinedScore,
    combinedScore,
    cv: cvScore,
    iq: iqScore,
    finalRank,
    notes: app.recruiter_notes || app.notes || '',
    _raw: app,
  }
}

/* --------------------------- ranking mappers ---------------------------- */

export function matchFromScore(score) {
  if (score >= 88) return 'Excellent'
  if (score >= 78) return 'Strong'
  if (score >= 65) return 'Good'
  return 'Fair'
}

export function normalizeRankingEntry(entry = {}, role = '') {
  const applicant = entry.applicant || entry.candidate || entry.user || {}
  const user = applicant.user || {}
  const applicantId =
    (typeof applicant === 'object' ? applicant.id ?? applicant.pk ?? user.id ?? user.pk : applicant) ??
    entry.applicant_id ??
    entry.candidate_id ??
    entry.user_id ??
    null
  const job = entry.job && typeof entry.job === 'object' ? entry.job : null
  const jobId = job?.id ?? job?.pk ?? entry.job_id ?? (typeof entry.job !== 'object' ? entry.job : null)
  const name =
    entry.applicant_name ||
    entry.candidate_name ||
    applicant.full_name ||
    user.full_name ||
    entry.name ||
    'Candidate'
  const iq = num(entry.iq_score, entry.iqScore, entry.iq_test_score, entry.iqTestScore, entry.score, entry.percentage, entry.total_score, entry.totalScore)
  const cv = num(entry.cv_score, entry.cvScore, entry.cv_match_score, entry.cvMatchScore)
  const combinedScore = num(entry.combined_score, entry.combinedScore)
  const finalRank = num(entry.final_rank, entry.finalRank, entry.rank)
  return {
    id: entry.id ?? entry.pk ?? entry.application_id ?? entry.applicationId ?? entry.applicant_id ?? entry.applicantId ?? entry.candidate_id ?? entry.candidateId ?? name,
    applicantId,
    email: entry.applicant_email || applicant.email || user.email || entry.email || '',
    jobId,
    testId: entry.test_id ?? entry.testId ?? entry.iq_test_id ?? entry.iqTestId ?? entry.test?.id ?? entry.iq_test?.id ?? entry.iqTest?.id ?? entry.result_id ?? entry.resultId ?? null,
    name,
    role: entry.job_title || role || '—',
    cv,
    iq,
    combinedScore,
    finalRank,
    rank: finalRank,
    match: matchFromScore(combinedScore),
    raw: entry,
  }
}
