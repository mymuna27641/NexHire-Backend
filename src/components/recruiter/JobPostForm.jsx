import { useState } from 'react'
import { AlertCircle, Briefcase, DollarSign, FileText, Send } from 'lucide-react'

const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship']
const EXPERIENCE = [
  { value: 'entry', label: 'Entry level' },
  { value: 'mid', label: 'Mid level' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead / Principal' },
]

export default function JobPostForm({ onCancel, onSaved, onSave }) {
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

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setSubmitError('')
  }

  async function submit(event) {
    event.preventDefault()
    setSubmitError('')

    const nextErrors = {}
    if (!form.title.trim()) nextErrors.title = 'Job title is required'
    if (!form.location.trim()) nextErrors.location = 'Location is required'
    if (form.salary_min && form.salary_max && Number(form.salary_min) > Number(form.salary_max)) {
      nextErrors.salary_max = 'Max must be greater than min'
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    try {
      setSubmitting(true)
      await onSave(form)
      onSaved?.()
    } catch (err) {
      setSubmitError(err.message || 'Failed to create the job post. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="job-post-form" onSubmit={submit}>
      <section className="form-section">
        <div className="form-section-head">
          <span className="section-icon"><Briefcase size={16} /></span>
          <div>
            <h5>Role Basics</h5>
            <p>Core information candidates will scan first.</p>
          </div>
        </div>

        <div className="field">
          <label>Job Title <span className="req">*</span></label>
          <input
            value={form.title}
            onChange={(event) => set('title', event.target.value)}
            placeholder="e.g. Senior React Developer"
            className={errors.title ? 'error' : ''}
          />
          {errors.title && <span className="field-err">{errors.title}</span>}
        </div>

        <div className="form-grid two">
          <div className="field">
            <label>Company</label>
            <input
              value={form.company_name}
              onChange={(event) => set('company_name', event.target.value)}
              placeholder="e.g. TechCorp Inc."
            />
          </div>
          <div className="field">
            <label>Location <span className="req">*</span></label>
            <input
              value={form.location}
              onChange={(event) => set('location', event.target.value)}
              placeholder="e.g. Remote, Dhaka BD"
              className={errors.location ? 'error' : ''}
            />
            {errors.location && <span className="field-err">{errors.location}</span>}
          </div>
        </div>

        <div className="form-grid two">
          <div className="field">
            <label>Job Type</label>
            <select value={form.type} onChange={(event) => set('type', event.target.value)}>
              {TYPES.map((type) => <option key={type}>{type}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Experience Level</label>
            <select
              value={form.experience_level}
              onChange={(event) => set('experience_level', event.target.value)}
            >
              {EXPERIENCE.map((level) => (
                <option key={level.value} value={level.value}>{level.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="form-section">
        <div className="form-section-head">
          <span className="section-icon"><DollarSign size={16} /></span>
          <div>
            <h5>Compensation & Timeline</h5>
            <p>Optional details for salary range and application deadline.</p>
          </div>
        </div>

        <div className="form-grid salary">
          <div className="field">
            <label>Salary Min</label>
            <input
              type="number"
              value={form.salary_min}
              onChange={(event) => set('salary_min', event.target.value)}
              placeholder="85000"
            />
          </div>
          <div className="field">
            <label>Salary Max</label>
            <input
              type="number"
              value={form.salary_max}
              onChange={(event) => set('salary_max', event.target.value)}
              placeholder="125000"
              className={errors.salary_max ? 'error' : ''}
            />
            {errors.salary_max && <span className="field-err">{errors.salary_max}</span>}
          </div>
          <div className="field">
            <label>Currency</label>
            <input
              value={form.salary_currency}
              onChange={(event) => set('salary_currency', event.target.value)}
              placeholder="USD"
            />
          </div>
          <div className="field">
            <label>Application Deadline</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(event) => set('deadline', event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="form-section">
        <div className="form-section-head">
          <span className="section-icon"><FileText size={16} /></span>
          <div>
            <h5>Role Details</h5>
            <p>Write the parts applicants need before applying.</p>
          </div>
        </div>

        <div className="field">
          <label>Required Skills</label>
          <input
            value={form.skills}
            onChange={(event) => set('skills', event.target.value)}
            placeholder="Comma separated, e.g. python, django, rest apis"
          />
        </div>

        <div className="field">
          <label>Description</label>
          <textarea
            value={form.description}
            onChange={(event) => set('description', event.target.value)}
            placeholder="Describe the role..."
            rows={4}
          />
        </div>

        <div className="form-grid two textareas">
          <div className="field">
            <label>Requirements</label>
            <textarea
              value={form.requirements}
              onChange={(event) => set('requirements', event.target.value)}
              placeholder="Qualifications and experience required..."
              rows={4}
            />
          </div>
          <div className="field">
            <label>Responsibilities</label>
            <textarea
              value={form.responsibilities}
              onChange={(event) => set('responsibilities', event.target.value)}
              placeholder="Day-to-day responsibilities..."
              rows={4}
            />
          </div>
        </div>
      </section>

      <section className="form-section publish-section">
        <div className="form-section-head">
          <span className="section-icon"><Send size={16} /></span>
          <div>
            <h5>Publish</h5>
            <p>Choose whether applicants can see this post now.</p>
          </div>
        </div>

        <div className="field">
          <label>Publish Status</label>
          <div className="radio-group">
            {['Open', 'Draft'].map((status) => (
              <label key={status} className={'radio-opt' + (form.status === status ? ' active' : '')}>
                <input
                  type="radio"
                  name="job-status"
                  value={status}
                  checked={form.status === status}
                  onChange={() => set('status', status)}
                />
                {status}
              </label>
            ))}
          </div>
        </div>

        {submitError && (
          <div className="form-submit-error">
            <AlertCircle size={14} /> {submitError}
          </div>
        )}

        <div className="form-actions-row">
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : form.status === 'Open' ? 'Publish Job Post' : 'Save as Draft'}
          </button>
        </div>
      </section>
    </form>
  )
}
