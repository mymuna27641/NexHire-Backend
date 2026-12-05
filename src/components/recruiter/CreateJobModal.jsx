import { useState } from 'react'
import { createPortal } from 'react-dom'
import { X, AlertCircle } from 'lucide-react'

const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship']
const EXPERIENCE = [
  { value: 'entry', label: 'Entry level' },
  { value: 'mid', label: 'Mid level' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead / Principal' },
]

export default function CreateJobModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    title: '',
    company_name: '',
    type: 'Full-time',
    experience_level: 'mid',
    location: '',
    salary_min: '',
    salary_max: '',
    salary_currency: 'USD',
    deadline: '',
    description: '',
    requirements: '',
    responsibilities: '',
    skills: '',
    status: 'Open',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: '' }))
  }

  async function submit(e) {
    e.preventDefault()
    setSubmitError('')
    const errs = {}
    if (!form.title.trim()) errs.title = 'Job title is required'
    if (!form.location.trim()) errs.location = 'Location is required'
    if (form.salary_min && form.salary_max && Number(form.salary_min) > Number(form.salary_max)) {
      errs.salary_max = 'Max must be greater than min'
    }
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    try {
      setSubmitting(true)
      await onSave(form)
      onClose()
    } catch (err) {
      setSubmitError(err.message || 'Failed to create the job post. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const modal = (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && !submitting && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <h3>Create Job Post</h3>
            <p>Fill in the details to publish a new position</p>
          </div>
          <button className="icon-btn" onClick={onClose} disabled={submitting}><X size={18} /></button>
        </div>

        <form onSubmit={submit}>
          <div className="modal-body">
            <div className="field">
              <label>Job Title <span className="req">*</span></label>
              <input
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="e.g. Senior React Developer"
                className={errors.title ? 'error' : ''}
              />
              {errors.title && <span className="field-err">{errors.title}</span>}
            </div>

            <div className="field-row">
              <div className="field">
                <label>Company</label>
                <input
                  value={form.company_name}
                  onChange={(e) => set('company_name', e.target.value)}
                  placeholder="e.g. TechCorp Inc."
                />
              </div>
              <div className="field">
                <label>Job Type</label>
                <select value={form.type} onChange={(e) => set('type', e.target.value)}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label>Experience Level</label>
                <select value={form.experience_level} onChange={(e) => set('experience_level', e.target.value)}>
                  {EXPERIENCE.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Location <span className="req">*</span></label>
                <input
                  value={form.location}
                  onChange={(e) => set('location', e.target.value)}
                  placeholder="e.g. Remote, Dhaka BD"
                  className={errors.location ? 'error' : ''}
                />
                {errors.location && <span className="field-err">{errors.location}</span>}
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label>Salary Min</label>
                <input
                  type="number"
                  value={form.salary_min}
                  onChange={(e) => set('salary_min', e.target.value)}
                  placeholder="85000"
                />
              </div>
              <div className="field">
                <label>Salary Max</label>
                <input
                  type="number"
                  value={form.salary_max}
                  onChange={(e) => set('salary_max', e.target.value)}
                  placeholder="125000"
                  className={errors.salary_max ? 'error' : ''}
                />
                {errors.salary_max && <span className="field-err">{errors.salary_max}</span>}
              </div>
              <div className="field" style={{ maxWidth: 110 }}>
                <label>Currency</label>
                <input
                  value={form.salary_currency}
                  onChange={(e) => set('salary_currency', e.target.value)}
                  placeholder="USD"
                />
              </div>
            </div>

            <div className="field">
              <label>Application Deadline</label>
              <input type="date" value={form.deadline} onChange={(e) => set('deadline', e.target.value)} />
            </div>

            <div className="field">
              <label>Required Skills</label>
              <input
                value={form.skills}
                onChange={(e) => set('skills', e.target.value)}
                placeholder="Comma separated, e.g. python, django, rest apis"
              />
            </div>

            <div className="field">
              <label>Description</label>
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Describe the role…"
                rows={3}
              />
            </div>

            <div className="field">
              <label>Requirements</label>
              <textarea
                value={form.requirements}
                onChange={(e) => set('requirements', e.target.value)}
                placeholder="Qualifications and experience required…"
                rows={2}
              />
            </div>

            <div className="field">
              <label>Responsibilities</label>
              <textarea
                value={form.responsibilities}
                onChange={(e) => set('responsibilities', e.target.value)}
                placeholder="Day-to-day responsibilities…"
                rows={2}
              />
            </div>

            <div className="field">
              <label>Publish Status</label>
              <div className="radio-group">
                {['Open', 'Draft'].map((s) => (
                  <label key={s} className={'radio-opt' + (form.status === s ? ' active' : '')}>
                    <input
                      type="radio"
                      name="job-status"
                      value={s}
                      checked={form.status === s}
                      onChange={() => set('status', s)}
                    />
                    {s}
                  </label>
                ))}
              </div>
            </div>

            {submitError && (
              <div className="field-err" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={14} /> {submitError}
              </div>
            )}
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving…'
                : form.status === 'Open' ? 'Publish Job Post' : 'Save as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  const modalRoot = document.querySelector('.recruiter-panel') || document.body
  return createPortal(modal, modalRoot)
}
