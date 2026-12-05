import { useState, useRef, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Plus, MapPin, Briefcase, Clock, Users, MoreHorizontal,
  Eye, XCircle, Trash2, ChevronDown, AlertCircle, X,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import { statusTone, colorFor, initials } from '../../data/mockData'
import JobPostForm from '../../components/recruiter/JobPostForm'

const STATUS_FILTERS = ['All', 'Open', 'Reviewing', 'Closed', 'Draft']

export default function JobPostings() {
  const { jobs, applicants, addJob, updateJob, deleteJob, loading, error } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [activeStatus, setActiveStatus] = useState('All')
  const [activeDept, setActiveDept] = useState('All Departments')
  const [showCreate, setShowCreate] = useState(() => new URLSearchParams(location.search).get('create') === '1')
  const [openMenu, setOpenMenu] = useState(null)
  const [actionError, setActionError] = useState('')
  const menuRef = useRef(null)
  const createFormRef = useRef(null)

  // Departments come from the jobs themselves (backend has no fixed dept list).
  const depts = useMemo(
    () => ['All Departments', ...new Set(jobs.map(j => j.dept).filter(Boolean))],
    [jobs],
  )

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [])

  useEffect(() => {
    if (new URLSearchParams(location.search).get('create') !== '1') return

    Promise.resolve().then(() => setShowCreate(true))
  }, [location.search])

  useEffect(() => {
    if (!showCreate) return

    Promise.resolve().then(() => {
      createFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [showCreate])

  function openCreateForm() {
    setShowCreate(true)
    requestAnimationFrame(() => {
      createFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function closeCreateModal() {
    setShowCreate(false)
    if (new URLSearchParams(location.search).get('create') === '1') {
      navigate('/recruiter/jobs', { replace: true })
    }
  }

  async function runAction(fn) {
    setActionError('')
    try {
      await fn()
    } catch (e) {
      setActionError(e.message || 'Action failed. Please try again.')
    } finally {
      setOpenMenu(null)
    }
  }

  const list = jobs.filter(j => {
    const statusOk = activeStatus === 'All' || j.status === activeStatus
    const deptOk = activeDept === 'All Departments' || j.dept === activeDept
    return statusOk && deptOk
  })

  const applicantsByJob = useMemo(() => {
    const map = new Map()
    applicants.forEach((applicant) => {
      if (applicant.jobId === null || applicant.jobId === undefined) return
      const key = String(applicant.jobId)
      map.set(key, [...(map.get(key) || []), applicant])
    })
    return map
  }, [applicants])

  const openCount = jobs.filter(j => j.status === 'Open').length

  return (
    <>
      <div className="page-head">
        <div>
          <h3>Job Postings</h3>
          <p>{jobs.length} positions · {openCount} currently open</p>
        </div>
        <button className="btn btn-primary" type="button" onClick={openCreateForm}>
          <Plus size={16} /> Create Job Post
        </button>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {STATUS_FILTERS.map(f => (
            <button
              key={f}
              className={'tab' + (activeStatus === f ? ' active' : '')}
              onClick={() => setActiveStatus(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <label className="select spacer" style={{ cursor: 'pointer' }}>
          <Briefcase size={15} />
          <select
            value={activeDept}
            onChange={e => setActiveDept(e.target.value)}
            style={{ border: 'none', outline: 'none', background: 'none', font: 'inherit', cursor: 'pointer', color: 'var(--text)' }}
          >
            {depts.map(d => <option key={d}>{d}</option>)}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>

      {(error || actionError) && (
        <div className="toast-banner" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
          <AlertCircle size={16} /> {actionError || error}
        </div>
      )}

      {showCreate && (
        <section ref={createFormRef} className="create-job-panel">
          <div className="create-job-head">
            <div>
              <span className="create-job-kicker">New position</span>
              <h4>Create Job Post</h4>
              <p>Build a clear post for applicants and publish it when ready.</p>
            </div>
            <button className="icon-btn" type="button" onClick={closeCreateModal} title="Close create form">
              <X size={17} />
            </button>
          </div>
          <JobPostForm
            onCancel={closeCreateModal}
            onSave={addJob}
            onSaved={closeCreateModal}
          />
        </section>
      )}

      <div className="grid cols-3">
        {loading && (
          <p className="muted" style={{ gridColumn: '1/-1', padding: '40px 0', textAlign: 'center' }}>
            Loading job postings…
          </p>
        )}
        {!loading && list.length === 0 && (
          <p className="muted" style={{ gridColumn: '1/-1', padding: '40px 0', textAlign: 'center' }}>
            No job postings match the current filters.
          </p>
        )}
        {list.map(j => {
          const jobApplicants = applicantsByJob.get(String(j.id)) || []

          return (
          <div className="card job-card" key={j.id}>
            <div className="job-top" style={{ position: 'relative' }}>
              <div className="job-ico" style={{ background: 'var(--primary-soft)' }}>
                {j.icon}
              </div>
              <button
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={e => { e.stopPropagation(); setOpenMenu(openMenu === j.id ? null : j.id) }}
              >
                <MoreHorizontal size={16} />
              </button>
              {openMenu === j.id && (
                <div className="ctx-menu" ref={menuRef}>
                  <button
                    className="ctx-item"
                    onClick={() => {
                      navigate('/recruiter/applicants', { state: { jobId: j.id, jobTitle: j.title } })
                      setOpenMenu(null)
                    }}
                  >
                    <Eye size={14} /> View Applicants
                  </button>
                  {j.status !== 'Closed' && (
                    <button
                      className="ctx-item"
                      onClick={() => runAction(() => updateJob(j.id, { status: 'Closed' }))}
                    >
                      <XCircle size={14} /> Close Position
                    </button>
                  )}
                  {j.status === 'Closed' && (
                    <button
                      className="ctx-item"
                      onClick={() => runAction(() => updateJob(j.id, { status: 'Open' }))}
                    >
                      <Eye size={14} /> Reopen
                    </button>
                  )}
                  <button
                    className="ctx-item danger"
                    onClick={() => runAction(() => deleteJob(j.id))}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              )}
            </div>

            <div>
              <h4>{j.title}</h4>
              <span className={'pill ' + (statusTone[j.status] || 'gray')} style={{ marginTop: 8 }}>
                {j.status}
              </span>
            </div>

            <div className="job-meta">
              <span><Briefcase size={13} /> {j.dept}</span>
              <span><Clock size={13} /> {j.type}</span>
              <span><MapPin size={13} /> {j.location}</span>
            </div>

            <div className="job-foot">
              <div className="applicants-mini">
                {jobApplicants.length > 0 ? (
                  <>
                    {jobApplicants.slice(0, 3).map(applicant => (
                      <div className="pa" key={applicant.id || applicant.email || applicant.name} style={{ background: colorFor(applicant.name) }}>
                        {initials(applicant.name)}
                      </div>
                    ))}
                    {jobApplicants.length > 3 && <div className="pa more">+{jobApplicants.length - 3}</div>}
                  </>
                ) : j.applicants > 0 ? (
                  <span className="muted" style={{ fontSize: 12 }}>
                    {j.applicants} applicant{j.applicants !== 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="muted" style={{ fontSize: 12 }}>No applicants yet</span>
                )}
              </div>
              <span className="muted" style={{ fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Users size={13} /> {j.ranked} ranked
              </span>
            </div>
          </div>
          )
        })}
      </div>

      <footer className="recruiter-page-footer">
        <span>NexHire</span>
        <span>Recruiter workspace</span>
      </footer>

      <div className="page-scroll-end" aria-hidden="true" />
    </>
  )
}
