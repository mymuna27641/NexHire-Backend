import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Briefcase, Calendar, Brain, FileText, Award, AlertCircle } from 'lucide-react'
import { getCVReview } from '../../api/aiApi'
import { isDemoSession } from '../../auth/demoAuth'
import { colorFor, initials } from '../../data/mockData'
import {
  formatScore,
  getApplicantScores,
  getCVArtifacts,
  readDetail,
  toList,
} from '../../utils/recruiter/applicantReview'

const STATUSES = ['New', 'Under Review', 'Shortlisted', 'Hired', 'Rejected']

const STATUS_ACTIVE = {
  New:           { borderColor: 'var(--info)',    background: 'var(--info-soft)',    color: 'var(--info)' },
  'Under Review':{ borderColor: 'var(--warning)', background: 'var(--warning-soft)', color: 'var(--warning)' },
  Shortlisted:   { borderColor: 'var(--success)', background: 'var(--success-soft)', color: 'var(--success)' },
  Hired:         { borderColor: 'var(--success)', background: 'var(--success-soft)', color: 'var(--success)' },
  Rejected:      { borderColor: 'var(--danger)',  background: 'var(--danger-soft)',  color: 'var(--danger)' },
}

export default function ReviewModal({ applicant, onClose, onUpdate }) {
  const [status, setStatus] = useState(applicant.status)
  const [notes, setNotes]   = useState(applicant.notes || '')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [cvReview, setCvReview] = useState(null)
  const [cvReviewLoading, setCvReviewLoading] = useState(false)
  const [cvReviewError, setCvReviewError] = useState('')
  const current = applicant
  const baseCVArtifacts = getCVArtifacts(current)
  const cvArtifacts = getCVArtifacts(current, cvReview)
  const { cv, iq, combinedScore, finalRank } = getApplicantScores(current, cvArtifacts)
  const phone = readDetail(current, ['phone', 'phone_number', 'contact_number'])
  const headline = readDetail(current, ['headline'])
  const location = readDetail(current, ['location'])
  const experience = readDetail(current, ['experience', 'experience_level'])
  const expectedSalary = readDetail(current, ['expected_salary'])
  const skills = toList(readDetail(current, ['skills']))
  const coverLetter = readDetail(current, ['cover_letter', 'application_message', 'message'])
  const cvFileUrl = readDetail(current, [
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
    'cv_upload_file',
    'cvUploadFile',
    'uploaded_cv',
    'uploaded_cv_url',
  ]) || cvArtifacts.uploadedUrl
  const hasCVFileUrl = typeof cvFileUrl === 'string' && cvFileUrl.trim()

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

    getCVReview(baseCVArtifacts.uploadId)
      .then((data) => {
        if (active) setCvReview(data?.data || data)
      })
      .catch((error) => {
        if (active) setCvReviewError(error.message || 'Could not load detailed CV analysis.')
      })
      .finally(() => {
        if (active) setCvReviewLoading(false)
      })

    return () => {
      active = false
    }
  }, [baseCVArtifacts.uploadId])

  async function save() {
    setSaveError('')
    try {
      setSaving(true)
      await onUpdate(current.id, { status, notes })
      onClose()
    } catch (e) {
      setSaveError(e.message || 'Failed to update status. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const modal = (
    <div className="recruiter-panel recruiter-review-portal">
      <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="modal" role="dialog" aria-modal="true" aria-label={`Review ${current.name}`}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48, height: 48, borderRadius: 14, flexShrink: 0,
                background: colorFor(current.name), display: 'grid',
                placeItems: 'center', color: '#fff', fontWeight: 700, fontSize: 16,
              }}
            >
              {initials(current.name)}
            </div>
            <div>
              <h3 style={{ fontSize: 17, marginBottom: 2 }}>{current.name}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{current.email}</p>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          <div className="review-grid">
            <div className="review-item">
              <div className="review-label"><Briefcase size={13} /> Applied For</div>
              <div className="review-val">{current.job}</div>
            </div>
            <div className="review-item">
              <div className="review-label"><Calendar size={13} /> Applied On</div>
              <div className="review-val">{current.applied}</div>
            </div>
          </div>

          {(headline || location || experience || expectedSalary || phone || coverLetter || skills.length > 0) && (
            <div className="review-grid" style={{ marginBottom: 14 }}>
              {headline && (
                <div className="review-item" style={{ gridColumn: '1 / -1' }}>
                  <div className="review-label">Professional Headline</div>
                  <div className="review-val">{headline}</div>
                </div>
              )}
              {location && (
                <div className="review-item">
                  <div className="review-label">Location</div>
                  <div className="review-val">{location}</div>
                </div>
              )}
              {experience && (
                <div className="review-item">
                  <div className="review-label">Experience</div>
                  <div className="review-val">{String(experience).replace(/-/g, '–')} years</div>
                </div>
              )}
              {expectedSalary !== '' && (
                <div className="review-item">
                  <div className="review-label">Expected Salary</div>
                  <div className="review-val">{Number(expectedSalary).toLocaleString()}</div>
                </div>
              )}
              {phone && (
                <div className="review-item">
                  <div className="review-label">Phone</div>
                  <div className="review-val">{phone}</div>
                </div>
              )}
              {skills.length > 0 && (
                <div className="review-item" style={{ gridColumn: '1 / -1' }}>
                  <div className="review-label">Skills</div>
                  <div className="review-val">{skills.join(', ')}</div>
                </div>
              )}
              {coverLetter && (
                <div className="review-item" style={{ gridColumn: '1 / -1' }}>
                  <div className="review-label">Candidate Message</div>
                  <div className="review-val">{coverLetter}</div>
                </div>
              )}
            </div>
          )}

          {hasCVFileUrl && (
            <div className="recruiter-cv-artifacts">
              <div className="recruiter-cv-artifacts-head">
                <div>
                  <FileText size={14} />
                  <strong>Applicant CV</strong>
                </div>
              </div>
              <div className="review-grid">
                <div className="review-item">
                  <div className="review-label">Uploaded CV</div>
                  <div className="review-val">
                    <a className="link" href={cvFileUrl} target="_blank" rel="noreferrer">Open CV file</a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {cvArtifacts.hasArtifacts && (
            <div className="recruiter-cv-artifacts">
              <div className="recruiter-cv-artifacts-head">
                <div>
                  <FileText size={14} />
                  <strong>CV Analysis</strong>
                </div>
                {cvArtifacts.score && <span>{cvArtifacts.score}% CV score</span>}
              </div>

              {(cvArtifacts.reviewedUrl || cvArtifacts.analysisId) && (
                <div className="review-grid">
                  <div className="review-item">
                    <div className="review-label">Reviewed CV</div>
                    <div className="review-val">
                      {cvArtifacts.reviewedUrl ? (
                        <a className="link" href={cvArtifacts.reviewedUrl} target="_blank" rel="noreferrer">Open review</a>
                      ) : (
                        `Analysis #${cvArtifacts.analysisId}`
                      )}
                    </div>
                  </div>
                </div>
              )}

              {cvArtifacts.summary && (
                <div className="cv-analysis-summary">
                  {cvArtifacts.summary}
                </div>
              )}

              {cvReviewLoading && (
                <div className="cv-analysis-summary">
                  Loading detailed CV analysis...
                </div>
              )}

              {!cvReviewLoading && cvReviewError && (
                <div className="cv-analysis-summary">
                  {cvReviewError}
                </div>
              )}

              {!cvReviewLoading && !cvReviewError && !cvArtifacts.hasDetails && cvArtifacts.score && (
                <div className="cv-analysis-summary">
                  CV score is available, but the server did not return the CV file or analysis details for this applicant.
                </div>
              )}

              {Boolean(cvArtifacts.skills.length || cvArtifacts.strengths.length || cvArtifacts.weaknesses.length) && (
                <div className="cv-analysis-chip-groups">
                  {cvArtifacts.skills.length > 0 && (
                    <div>
                      <span>Skills</span>
                      <p>{cvArtifacts.skills.slice(0, 8).join(', ')}</p>
                    </div>
                  )}
                  {cvArtifacts.strengths.length > 0 && (
                    <div>
                      <span>Strengths</span>
                      <p>{cvArtifacts.strengths.slice(0, 4).join(', ')}</p>
                    </div>
                  )}
                  {cvArtifacts.weaknesses.length > 0 && (
                    <div>
                      <span>Review Notes</span>
                      <p>{cvArtifacts.weaknesses.slice(0, 4).join(', ')}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="score-card">
            <div className="score-head">AI Evaluation</div>
            <div className="score-metrics">
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 750, color: 'var(--primary)' }}>{formatScore(cv)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', marginTop: 3 }}>
                  <FileText size={11} /> CV Score
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 750, color: 'var(--info)' }}>{formatScore(iq)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', marginTop: 3 }}>
                  <Brain size={11} /> IQ Score
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 750, color: 'var(--success)' }}>{formatScore(combinedScore)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', marginTop: 3 }}>
                  <Award size={11} /> Combined Score
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 750, color: 'var(--text)' }}>{finalRank ? `#${finalRank}` : '—'}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', marginTop: 3 }}>
                  Final Rank
                </div>
              </div>
            </div>
            <div className="score-track" style={{ marginTop: 14 }}>
              <div className="score-fill" style={{ width: (combinedScore || 0) + '%' }} />
            </div>
          </div>

          <div className="field">
            <label>Update Status</label>
            <div className="radio-group">
              {STATUSES.map(s => (
                <label
                  key={s}
                  className="radio-opt"
                  style={status === s ? STATUS_ACTIVE[s] : {}}
                >
                  <input
                    type="radio"
                    name="review-status"
                    value={s}
                    checked={status === s}
                    onChange={() => setStatus(s)}
                  />
                  {s}
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Notes</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Add interview notes, observations, or follow-up actions…"
              rows={3}
            />
          </div>
        </div>

        {saveError && (
          <div className="field-err" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 20px' }}>
            <AlertCircle size={14} /> {saveError}
          </div>
        )}

        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}
