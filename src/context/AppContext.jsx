import { useState, useEffect, useCallback } from 'react'
import { AppContext } from './AppContextBase'
import { isDemoSession } from '../auth/demoAuth'
import { unwrapList } from '../api/client'
import {
  listJobs,
  listMyJobs,
  createJob as createJobApi,
  updateJob as updateJobApi,
  deleteJob as deleteJobApi,
} from '../api/jobsApi'
import {
  jobApplicants,
  recruiterAllApplications,
  updateApplicationStatus,
} from '../api/applicationsApi'
import { combinedLeaderboard, cvLeaderboard } from '../api/rankingsApi'
import {
  normalizeJob,
  normalizeApplication,
  toJobPayload,
  JOB_STATUS_TO_API,
  APP_STATUS_TO_API,
} from '../api/normalize'
import { demoRecruiterApplicants, demoRecruiterJobs } from '../data/demoRecruiter'

function applicantId(record = {}) {
  const upload = record.cv_upload ?? record.upload ?? record.resume_upload ?? record.cvUpload ?? {}
  const application = record.application ?? record.job_application ?? record.jobApplication ?? {}
  const applicant =
    record.applicant ??
    record.candidate ??
    record.user ??
    upload.applicant ??
    upload.candidate ??
    application.applicant ??
    application.candidate
  if (applicant && typeof applicant === 'object') {
    return applicant.id ?? applicant.pk ?? applicant.user?.id ?? applicant.user?.pk ?? null
  }
  return applicant ?? record.applicant_id ?? record.candidate_id ?? record.user_id ?? null
}

function normalizeKey(value) {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'object') return ''
  return String(value).trim().toLowerCase()
}

function objectId(value) {
  if (value && typeof value === 'object') return value.id ?? value.pk ?? null
  return value ?? null
}

function uploadId(record = {}) {
  const upload = record.cv_upload ?? record.upload ?? record.resume_upload ?? record.cvUpload ?? {}
  return (
    objectId(upload) ??
    upload.id ??
    upload.pk ??
    record.cv_upload_id ??
    record.cvUploadId ??
    record.upload_id ??
    record.uploadId ??
    record.result_id ??
    record.resultId ??
    null
  )
}

function applicationId(record = {}) {
  const application = record.application ?? record.job_application ?? record.jobApplication
  return (
    objectId(application) ??
    record.application_id ??
    record.applicationId ??
    record.job_application_id ??
    record.jobApplicationId ??
    null
  )
}

function recordJobId(record = {}, fallbackJobId = null) {
  const upload = record.cv_upload ?? record.upload ?? record.resume_upload ?? record.cvUpload ?? {}
  return (
    objectId(record.job) ??
    objectId(upload.job) ??
    record.job_id ??
    record.jobId ??
    fallbackJobId
  )
}

function applicantEmail(record = {}) {
  const upload = record.cv_upload ?? record.upload ?? record.resume_upload ?? record.cvUpload ?? {}
  const application = record.application ?? record.job_application ?? record.jobApplication ?? {}
  const applicant = record.applicant ?? record.candidate ?? record.user ?? application.applicant ?? upload.applicant ?? {}
  const user = applicant.user || {}
  const uploadApplicant = upload.applicant || {}
  const uploadUser = uploadApplicant.user || {}

  return (
    record.applicant_email ||
    record.candidate_email ||
    record.email ||
    applicant.email ||
    user.email ||
    upload.applicant_email ||
    uploadApplicant.email ||
    uploadUser.email ||
    ''
  )
}

function applicantName(record = {}) {
  const upload = record.cv_upload ?? record.upload ?? record.resume_upload ?? record.cvUpload ?? {}
  const application = record.application ?? record.job_application ?? record.jobApplication ?? {}
  const applicant = record.applicant ?? record.candidate ?? record.user ?? application.applicant ?? upload.applicant ?? {}
  const user = applicant.user || {}
  const uploadApplicant = upload.applicant || {}
  const uploadUser = uploadApplicant.user || {}

  return (
    record.applicant_name ||
    record.candidate_name ||
    record.name ||
    applicant.full_name ||
    applicant.name ||
    user.full_name ||
    user.name ||
    upload.applicant_name ||
    uploadApplicant.full_name ||
    uploadApplicant.name ||
    uploadUser.full_name ||
    uploadUser.name ||
    ''
  )
}

function identityKeys(record = {}, fallbackJobId = null) {
  const jobId = normalizeKey(recordJobId(record, fallbackJobId))
  const keys = []
  const add = (type, value) => {
    const key = normalizeKey(value)
    if (jobId && key) keys.push(`${jobId}:${type}:${key}`)
  }

  add('application', applicationId(record))
  add('upload', uploadId(record))
  add('applicant', applicantId(record))
  add('email', applicantEmail(record))
  add('name', applicantName(record))

  return keys
}

function buildUniqueIdentityIndex(rows = [], jobId = null) {
  const index = new Map()
  const duplicates = new Set()

  rows.forEach((row) => {
    identityKeys(row, jobId).forEach((key) => {
      if (index.has(key)) duplicates.add(key)
      else index.set(key, row)
    })
  })

  duplicates.forEach((key) => index.delete(key))
  return index
}

function findIdentityMatch(record = {}, index, jobId = null) {
  for (const key of identityKeys(record, jobId)) {
    const match = index.get(key)
    if (match) return match
  }
  return null
}

function firstPresent(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== '') return value
  }
  return undefined
}

function cvScoreFrom(ranking = {}) {
  return firstPresent(
    ranking.cv_score,
    ranking.cvScore,
    ranking.cv_match_score,
    ranking.cvMatchScore,
    ranking.score,
    ranking.percentage,
    ranking.total_score,
    ranking.totalScore,
  )
}

function cvUploadFrom(ranking = {}) {
  return ranking.cv_upload ?? ranking.upload ?? ranking.resume_upload ?? ranking.cvUpload ?? null
}

function cvAnalysisFrom(ranking = {}) {
  return (
    ranking.cv_analysis ??
    ranking.cvAnalysis ??
    ranking.analysis ??
    ranking.cv_analysis_result ??
    ranking.cvAnalysisResult ??
    ranking.cv_result ??
    ranking.cvResult ??
    null
  )
}

function applicationJobInfo(application = {}) {
  const job = application.job && typeof application.job === 'object' ? application.job : null
  const jobId =
    objectId(application.job) ??
    application.job_id ??
    application.jobId ??
    application.job?.id ??
    application.job?.pk ??
    null
  const jobTitle =
    job?.title ??
    job?.name ??
    application.job_title ??
    application.jobTitle ??
    application.job_name ??
    application.jobName ??
    ''

  return { jobId, jobTitle }
}

function hasJobInfo(application = {}) {
  const { jobId } = applicationJobInfo(application)
  return jobId !== null && jobId !== undefined && jobId !== ''
}

function enrichApplication(application, job, ranking, cvRanking) {
  const cvUpload = cvRanking ? cvUploadFrom(cvRanking) : null
  const cvAnalysis = cvRanking ? cvAnalysisFrom(cvRanking) : null

  return {
    ...application,
    job: {
      id: job.id ?? job.pk,
      title: job.title || job.name || 'Untitled role',
    },
    ...(ranking
      ? {
          iq_score: ranking.iq_score,
          cv_score: ranking.cv_score,
          combined_score: ranking.combined_score,
          final_rank: ranking.final_rank,
          combined_ranking: ranking,
        }
      : {}),
    ...(cvRanking
      ? {
          cv_score: firstPresent(cvScoreFrom(cvRanking), ranking?.cv_score, application.cv_score),
          cv_upload: cvUpload || application.cv_upload,
          cv_upload_id: firstPresent(uploadId(cvRanking), application.cv_upload_id),
          cv_analysis: cvAnalysis || application.cv_analysis,
          cv_leaderboard: cvRanking,
        }
      : {}),
  }
}

async function loadRankingsForJob(job) {
  const [rankingsRes, cvRankingsRes] = await Promise.all([
    combinedLeaderboard(job.id).catch((e) => {
      console.warn(`Failed to load rankings for job ${job.id}:`, e.message)
      return []
    }),
    cvLeaderboard(job.id).catch((e) => {
      console.warn(`Failed to load CV rankings for job ${job.id}:`, e.message)
      return []
    }),
  ])

  return {
    rankingsByApplicant: new Map(
      unwrapList(rankingsRes)
        .map((ranking) => [applicantId(ranking), ranking])
        .filter(([id]) => id !== null && id !== undefined)
        .map(([id, ranking]) => [String(id), ranking]),
    ),
    cvRankingsByIdentity: buildUniqueIdentityIndex(unwrapList(cvRankingsRes), job.id),
  }
}

function normalizeApplicationsForJob(applications, job, rankingIndexes) {
  return unwrapList(applications).map((application) => {
    const id = applicantId(application)
    const ranking = id === null || id === undefined
      ? null
      : rankingIndexes.rankingsByApplicant.get(String(id))
    const cvRanking = findIdentityMatch(application, rankingIndexes.cvRankingsByIdentity, job.id)
    return normalizeApplication(enrichApplication(application, job, ranking, cvRanking))
  })
}

async function loadRecruiterVisibleJobs() {
  const myJobs = unwrapList(await listMyJobs())
  if (myJobs.length) return myJobs

  try {
    return unwrapList(await listJobs())
  } catch (error) {
    console.warn('Failed to load public jobs fallback for recruiter:', error.message)
    return myJobs
  }
}

export function AppProvider({ children }) {
  const [jobs, setJobs] = useState([])
  const [applicants, setApplicants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    if (isDemoSession()) {
      setJobs(demoRecruiterJobs)
      setApplicants(demoRecruiterApplicants)
      setLoading(false)
      return
    }

    try {
      const rawJobs = await loadRecruiterVisibleJobs()
      const normalizedJobs = rawJobs.map(normalizeJob)
      const jobsById = new Map(rawJobs.map((job) => [String(job.id ?? job.pk), job]))

      let allApplications = []
      let canUseRecruiterAll = false

      try {
        allApplications = unwrapList(await recruiterAllApplications())
        canUseRecruiterAll =
          allApplications.length > 0 &&
          (allApplications.every(hasJobInfo) || rawJobs.length === 1)
      } catch (e) {
        console.warn('Failed to load recruiter applications:', e.message)
      }

      let applicantGroups

      if (canUseRecruiterAll) {
        const applicationsByJob = new Map()
        allApplications.forEach((application) => {
          const { jobId, jobTitle } = applicationJobInfo(application)
          const fallbackSingleJob = rawJobs.length === 1 ? rawJobs[0] : null
          const resolvedJobId = jobId ?? fallbackSingleJob?.id ?? fallbackSingleJob?.pk
          const key = String(resolvedJobId)
          const fallbackJob = jobsById.get(key)
          const job = fallbackJob || fallbackSingleJob || { id: resolvedJobId, title: jobTitle }
          const enrichedApplication = {
            ...application,
            job: {
              ...(typeof application.job === 'object' && application.job ? application.job : {}),
              id: job.id ?? job.pk ?? resolvedJobId,
              title: job.title || job.name || jobTitle || 'Untitled role',
            },
          }
          applicationsByJob.set(key, [
            ...(applicationsByJob.get(key) || []),
            enrichedApplication,
          ])
        })

        applicantGroups = await Promise.all(
          rawJobs.map(async (job) => {
            const rankingIndexes = await loadRankingsForJob(job)
            return normalizeApplicationsForJob(
              applicationsByJob.get(String(job.id ?? job.pk)) || [],
              job,
              rankingIndexes,
            )
          }),
        )
      } else {
        applicantGroups = await Promise.all(
          rawJobs.map(async (job) => {
            const [applicationsRes, rankingIndexes] = await Promise.all([
              jobApplicants(job.id).catch((e) => {
                console.warn(`Failed to load applicants for job ${job.id}:`, e.message)
                return []
              }),
              loadRankingsForJob(job),
            ])

            return normalizeApplicationsForJob(applicationsRes, job, rankingIndexes)
          }),
        )
      }

      setJobs(normalizedJobs)
      setApplicants(applicantGroups.flat())
    } catch (e) {
      setError(e.message || 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAll()
  }, [loadAll])

  // Create a job from the modal form, then prepend it to the list.
  // Create returns the job directly; some endpoints wrap it under `data`.
  async function addJob(form) {
    if (isDemoSession()) {
      const created = normalizeJob({
        ...toJobPayload(form),
        id: `demo-job-${Date.now()}`,
        created_at: new Date().toISOString(),
      })
      setJobs((prev) => [created, ...prev])
      return created
    }

    const created = await createJobApi(toJobPayload(form))
    setJobs((prev) => [normalizeJob(created?.data || created || {}), ...prev])
    return created
  }

  // Apply UI-level changes (e.g. { status: 'Closed' }) with optimistic update.
  async function updateJob(id, changes) {
    const prev = jobs
    setJobs((list) => list.map((j) => (j.id === id ? { ...j, ...changes } : j)))
    if (isDemoSession()) return

    try {
      const payload = {}
      if (changes.status) payload.status = JOB_STATUS_TO_API[changes.status] || 'active'
      if (changes.title) payload.title = changes.title
      const updated = await updateJobApi(id, payload)
      const job = updated?.data || updated
      if (job) setJobs((list) => list.map((j) => (j.id === id ? normalizeJob(job) : j)))
    } catch (e) {
      setJobs(prev) // revert
      throw e
    }
  }

  async function deleteJob(id) {
    const prev = jobs
    setJobs((list) => list.filter((j) => j.id !== id))
    if (isDemoSession()) return

    try {
      await deleteJobApi(id)
    } catch (e) {
      setJobs(prev) // revert
      throw e
    }
  }

  // Update an application's status / notes via PATCH /applications/{id}/status/.
  async function updateApplicant(id, changes) {
    const prev = applicants
    setApplicants((list) => list.map((a) => (a.id === id ? { ...a, ...changes } : a)))
    if (isDemoSession()) return

    try {
      const body = {}
      if (changes.status) body.status = APP_STATUS_TO_API[changes.status] || 'applied'
      if (changes.notes !== undefined) body.recruiter_notes = changes.notes
      await updateApplicationStatus(id, body)
    } catch (e) {
      setApplicants(prev) // revert
      throw e
    }
  }

  return (
    <AppContext.Provider
      value={{
        jobs,
        applicants,
        loading,
        error,
        refresh: loadAll,
        addJob,
        updateJob,
        deleteJob,
        updateApplicant,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
