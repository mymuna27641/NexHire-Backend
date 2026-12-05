import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  BarChart3,
  Brain,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  UserRound,
  AlertTriangle,
} from 'lucide-react'
import { getCVAnalysisResult, getCVReview } from '../../api/aiApi'
import { getApplication } from '../../api/applicationsApi'
import { isDemoSession } from '../../auth/demoAuth'
import { useApp } from '../../context/useApp'
import { colorFor, initials, statusTone } from '../../data/mockData'
import {
  absolutizeRecruiterFileUrl,
  applicantRouteId,
  firstObject,
  firstText,
  formatScore,
  getApplicantProfileDetails,
  getApplicantScores,
  getCVArtifacts,
  readDetail,
} from '../../utils/recruiter/applicantReview'

const formatDetail = (value, fallback = 'Not provided') => {
  if (value === 0) return '0'
  if (!value) return fallback
  return String(value).replace(/-/g, ' ')
}

const formatSalary = (value) => {
  if (value === 0) return '0'
  if (!value) return 'Not provided'
  const number = Number(value)
  return Number.isFinite(number) ? number.toLocaleString() : String(value)
}

const unwrapApplicationDetail = (data) => {
  const payload = firstObject(data?.data, data?.result, data)
  const application = firstObject(
    payload.application,
    payload.job_application,
    payload.jobApplication,
  )

  return {
    ...application,
    ...payload,
  }
}

const unwrapCVResponse = (data) =>
  firstObject(
    data?.data,
    data?.result,
    data?.analysis,
    data?.cv_analysis,
    data,
  )

const safeResult = (result) =>
  result.status === 'fulfilled' ? result.value : null

const fileExtension = (url = '') => {
  const match = String(url).toLowerCase().match(/\.([a-z0-9]+)(?:[?#\s]|$)/)
  return match?.[1] || ''
}

const previewUrlFor = (url = '') => {
  const absoluteUrl = absolutizeRecruiterFileUrl(url)
  const ext = fileExtension(absoluteUrl)

  if (!absoluteUrl) return ''
  if (['doc', 'docx'].includes(ext)) {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absoluteUrl)}`
  }
  return absoluteUrl
}

function MetricCard({ icon, label, value, helper }) {
  return (
    <div className="applicant-detail-metric">
      <div className="applicant-detail-metric-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {helper && <small>{helper}</small>}
      </div>
    </div>
  )
}

function DetailItem({ icon, label, value }) {
  return (
    <div className="review-item">
      <div className="review-label">{icon} {label}</div>
      <div className="review-val">{value}</div>
    </div>
  )
}

function InsightList({ icon, tone, empty, items }) {
  return (
    <div className="applicant-insight-list">
      {items.length ? (
        items.map((item, index) => (
          <div className="applicant-insight-row" key={`${item}-${index}`}>
            {icon}
            <span className={tone}>{item}</span>
          </div>
        ))
      ) : (
        <div className="applicant-detail-empty-line">{empty}</div>
      )}
    </div>
  )
}

function CompatibilityBar({ label, value, icon, tone }) {
  const hasValue = value !== null && value !== undefined
  const width = hasValue ? `${value}%` : '0%'

  return (
    <div className="compatibility-bar-row">
      <div className="compatibility-bar-label">
        {icon}
        <span>{label}</span>
      </div>
      <div className="compatibility-bar-track" aria-label={`${label}: ${hasValue ? `${value}%` : 'not available'}`}>
        <div className={`compatibility-bar-fill score-fill-animated ${tone}`} style={{ width }} />
      </div>
      <strong>{hasValue ? `${value}%` : '-'}</strong>
    </div>
  )
}

function CVPreview({ cvFileUrl, loading }) {
  const absoluteUrl = absolutizeRecruiterFileUrl(cvFileUrl)
  const previewUrl = previewUrlFor(cvFileUrl)
  const ext = fileExtension(absoluteUrl)
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)

  if (!absoluteUrl) {
    return (
      <div className="applicant-cv-preview-empty">
        <FileText size={22} />
        <strong>{loading ? 'Loading CV file' : 'No CV file returned'}</strong>
        <span>
          {loading
            ? 'Checking the application detail and CV review data for the uploaded file.'
            : 'The application exists, but the backend did not include a CV file URL.'}
        </span>
      </div>
    )
  }

  return (
    <>
      <div className="applicant-cv-toolbar">
        <span>{ext ? `${ext.toUpperCase()} CV file` : 'Uploaded CV'}</span>
        <a className="btn btn-ghost" href={absoluteUrl} target="_blank" rel="noreferrer">
          <ExternalLink size={15} /> Open CV
        </a>
      </div>
      <div className="applicant-cv-preview-frame">
        {isImage ? (
          <img src={previewUrl} alt="Applicant CV preview" />
        ) : (
          <iframe title="Applicant CV preview" src={previewUrl} loading="lazy" />
        )}
      </div>
    </>
  )
}

export default function ApplicantDetail() {
  const { applicantId } = useParams()
  const { applicants, loading, error, refresh } = useApp()
  const [applicationDetail, setApplicationDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [cvReview, setCvReview] = useState(null)
  const [cvReviewLoading, setCvReviewLoading] = useState(false)
  const [cvReviewError, setCvReviewError] = useState('')

  const applicant = useMemo(
    () => applicants.find((item) => String(applicantRouteId(item)) === String(applicantId)),
    [applicantId, applicants],
  )
  const applicantWithDetail = useMemo(() => {
    if (!applicant || !applicationDetail) return applicant

    return {
      ...applicant,
      _raw: {
        ...(applicant._raw || {}),
        ...applicationDetail,
      },
    }
  }, [applicant, applicationDetail])
  const baseCVArtifacts = useMemo(() => getCVArtifacts(applicantWithDetail || {}), [applicantWithDetail])
  const cvArtifacts = useMemo(() => getCVArtifacts(applicantWithDetail || {}, cvReview), [applicantWithDetail, cvReview])
  const profile = useMemo(() => getApplicantProfileDetails(applicantWithDetail || {}), [applicantWithDetail])
  const scores = useMemo(() => getApplicantScores(applicantWithDetail || {}, cvArtifacts), [applicantWithDetail, cvArtifacts])
  const combinedScore = scores.combinedScore ??
    (scores.cv !== null && scores.iq !== null ? Math.round(scores.cv * 0.6 + scores.iq * 0.4) : null)
  const cvFileUrl = firstText(
    readDetail(applicantWithDetail || {}, [
      'resume',
      'resume_url',
      'resumeUrl',
      'resume_file',
      'resumeFile',
      'cv_file',
      'cv_file_url',
      'cvFile',
      'cvFileUrl',
      'cv_url',
      'cvUrl',
      'file',
      'file_url',
      'uploaded_cv',
      'uploaded_cv_url',
    ]),
    cvArtifacts.uploadedUrl,
  )

  useEffect(() => {
    let active = true
    const applicationId = applicant?.id ?? applicant?._raw?.id ?? applicant?._raw?.pk
    const shouldFetchDetail = Boolean(applicationId && !isDemoSession())

    Promise.resolve().then(() => {
      if (!active) return
      setApplicationDetail(null)
      setDetailError('')
      setDetailLoading(shouldFetchDetail)
    })

    if (!shouldFetchDetail) {
      return () => {
        active = false
      }
    }

    getApplication(applicationId)
      .then((data) => {
        if (active) setApplicationDetail(unwrapApplicationDetail(data))
      })
      .catch((fetchError) => {
        if (active) {
          setDetailError(fetchError.message || 'Could not load full application detail.')
        }
      })
      .finally(() => {
        if (active) setDetailLoading(false)
      })

    return () => {
      active = false
    }
  }, [applicant?.id, applicant?._raw?.id, applicant?._raw?.pk])

  useEffect(() => {
    let active = true
    const shouldFetchCVReview = Boolean(baseCVArtifacts.uploadId && !isDemoSession())

    Promise.resolve().then(() => {
      if (!active) return
      setCvReview(null)
      setCvReviewError('')
      setCvReviewLoading(shouldFetchCVReview)
    })

    if (!shouldFetchCVReview) {
      return () => {
        active = false
      }
    }

    Promise.allSettled([
      getCVReview(baseCVArtifacts.uploadId),
      getCVAnalysisResult(baseCVArtifacts.uploadId),
    ])
      .then(([reviewResult, analysisResult]) => {
        if (!active) return

        const reviewPayload = unwrapCVResponse(safeResult(reviewResult))
        const analysisPayload = unwrapCVResponse(safeResult(analysisResult))
        const hasPayload = Object.keys(reviewPayload).length || Object.keys(analysisPayload).length

        if (hasPayload) {
          setCvReview({
            ...analysisPayload,
            ...reviewPayload,
            review: firstObject(reviewPayload.review, reviewPayload.cv_review, reviewPayload),
            cv_review: firstObject(reviewPayload.cv_review, reviewPayload.review, reviewPayload),
            cv_result: analysisPayload,
            analysis: firstObject(analysisPayload.analysis, analysisPayload.cv_analysis, analysisPayload),
            cv_analysis: firstObject(analysisPayload.cv_analysis, analysisPayload.analysis, analysisPayload),
          })
          return
        }

        const failed = reviewResult.status === 'rejected' ? reviewResult.reason : analysisResult.reason
        setCvReviewError(failed?.message || 'Could not load detailed CV analysis.')
      })
      .finally(() => {
        if (active) setCvReviewLoading(false)
      })

    return () => {
      active = false
    }
  }, [baseCVArtifacts.uploadId])

  if (loading) {
    return (
      <div className="card panel applicant-detail-state">
        <FileText size={24} />
        <h3>Loading applicant profile</h3>
        <p>Fetching applicant, CV, and score details.</p>
      </div>
    )
  }

  if (!applicant) {
    const hasLoadError = Boolean(error)

    return (
      <div className="card panel applicant-detail-state">
        <AlertTriangle size={24} />
        <h3>{hasLoadError ? 'Could not load applicant data' : 'Applicant not found'}</h3>
        <p>{error || 'This applicant is not available in the current recruiter list.'}</p>
        <div className="applicant-detail-state-actions">
          {hasLoadError && (
            <button type="button" className="btn btn-primary" onClick={refresh}>
              Try Again
            </button>
          )}
          <Link to="/recruiter/applicants" className={hasLoadError ? 'btn btn-secondary' : 'btn btn-primary'}>
            <ArrowLeft size={15} /> Back to Applicants
          </Link>
        </div>
      </div>
    )
  }

  const currentApplicant = applicantWithDetail || applicant
  const rankLabel = scores.finalRank ? `#${scores.finalRank}` : '-'
  const statusClass = statusTone[currentApplicant.status] || 'gray'
  const cvAnalysisLabel = cvReviewLoading
    ? 'Loading detailed CV analysis...'
    : cvReviewError ||
      (!cvFileUrl && detailError ? detailError : '') ||
      (!cvArtifacts.hasDetails && cvArtifacts.score
        ? 'CV score is available, but the server did not return detailed CV analysis.'
        : '')

  return (
    <div className="applicant-detail-page">
      <div className="page-head applicant-detail-head">
        <div>
          <Link to="/recruiter/applicants" className="applicant-back-link">
            <ArrowLeft size={15} /> Applicants
          </Link>
          <h3>{currentApplicant.name}</h3>
          <p>{currentApplicant.email || 'No email provided'}</p>
        </div>
        <span className={`pill ${statusClass}`}>{currentApplicant.status}</span>
      </div>

      <section className="card applicant-detail-hero">
        <div className="applicant-detail-person">
          <div className="applicant-detail-avatar" style={{ background: colorFor(currentApplicant.name) }}>
            {initials(currentApplicant.name)}
          </div>
          <div>
            <h2>{currentApplicant.name}</h2>
            <p>{profile.headline || currentApplicant.job}</p>
            <div className="applicant-detail-contact">
              {currentApplicant.email && <span><Mail size={13} /> {currentApplicant.email}</span>}
              {profile.phone && <span><Phone size={13} /> {profile.phone}</span>}
              {profile.location && <span><MapPin size={13} /> {profile.location}</span>}
            </div>
          </div>
        </div>

        <div className="applicant-detail-metrics">
          <MetricCard icon={<FileText size={18} />} label="CV Score" value={formatScore(scores.cv)} helper="resume match" />
          <MetricCard icon={<Brain size={18} />} label="IQ Score" value={formatScore(scores.iq)} helper="assessment" />
          <MetricCard icon={<Award size={18} />} label="Combined" value={formatScore(combinedScore)} helper={`rank ${rankLabel}`} />
        </div>
      </section>

      <div className="applicant-detail-layout">
        <section className="card panel applicant-detail-main-card">
          <div className="panel-head">
            <div>
              <h4>Profile Details</h4>
              <p className="muted">Application and candidate profile information.</p>
            </div>
            <UserRound size={18} />
          </div>

          <div className="review-grid applicant-profile-grid">
            <DetailItem icon={<Briefcase size={13} />} label="Applied For" value={currentApplicant.job} />
            <DetailItem icon={<Calendar size={13} />} label="Applied On" value={currentApplicant.applied} />
            <DetailItem icon={<MapPin size={13} />} label="Location" value={formatDetail(profile.location)} />
            <DetailItem icon={<Phone size={13} />} label="Phone" value={formatDetail(profile.phone)} />
            <DetailItem icon={<UserRound size={13} />} label="Experience" value={formatDetail(profile.experience)} />
            <DetailItem icon={<Award size={13} />} label="Expected Salary" value={formatSalary(profile.expectedSalary)} />
          </div>

          {profile.skills.length > 0 && (
            <div className="applicant-skill-tags">
              {profile.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          )}

          {profile.coverLetter && (
            <div className="applicant-message-box">
              <span>Candidate Message</span>
              <p>{profile.coverLetter}</p>
            </div>
          )}
        </section>

        <section className="card panel applicant-compatibility-card">
          <div className="panel-head">
            <div>
              <h4>Job Compatibility</h4>
              <p className="muted">CV, IQ, and combined score comparison.</p>
            </div>
            <BarChart3 size={18} />
          </div>

          <div className="compatibility-bars">
            <CompatibilityBar label="CV Score" value={scores.cv} icon={<FileText size={14} />} tone="cv" />
            <CompatibilityBar label="IQ Score" value={scores.iq} icon={<Brain size={14} />} tone="iq" />
            <CompatibilityBar label="Combined Score" value={combinedScore} icon={<Award size={14} />} tone="combined" />
          </div>
        </section>

        <section className="card panel applicant-cv-card">
          <div className="panel-head">
            <div>
              <h4>CV</h4>
              <p className="muted">Uploaded resume file for this application.</p>
            </div>
            <FileText size={18} />
          </div>
          <CVPreview cvFileUrl={cvFileUrl} loading={detailLoading || cvReviewLoading} />
        </section>

        <section className="card panel applicant-cv-analysis-card">
          <div className="panel-head">
            <div>
              <h4>CV Analysis</h4>
              <p className="muted">AI summary, extracted skills, strengths, and weaknesses.</p>
            </div>
            {cvArtifacts.score && <span className="applicant-analysis-score">{cvArtifacts.score}% CV score</span>}
          </div>

          {cvArtifacts.summary && <p className="applicant-analysis-summary">{cvArtifacts.summary}</p>}
          {cvAnalysisLabel && <p className="applicant-analysis-summary muted">{cvAnalysisLabel}</p>}

          {cvArtifacts.skills.length > 0 && (
            <div className="applicant-analysis-skills">
              {cvArtifacts.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          )}

          <div className="applicant-analysis-columns">
            <div>
              <h5><CheckCircle2 size={15} /> Strengths</h5>
              <InsightList
                icon={<CheckCircle2 size={15} />}
                tone="positive"
                items={cvArtifacts.strengths}
                empty="No strengths were returned."
              />
            </div>
            <div>
              <h5><AlertTriangle size={15} /> Weaknesses</h5>
              <InsightList
                icon={<AlertTriangle size={15} />}
                tone="warning"
                items={cvArtifacts.weaknesses}
                empty="No weaknesses were returned."
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
