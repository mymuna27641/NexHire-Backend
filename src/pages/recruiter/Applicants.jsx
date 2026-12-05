import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Filter, Download, Search, ChevronDown,
  CheckCircle, ArrowUpDown, ArrowUp, ArrowDown, AlertCircle,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import { statusTone, colorFor, initials } from '../../data/mockData'
import ReviewModal from '../../components/recruiter/ReviewModal'
import { applicantRouteId } from '../../utils/recruiter/applicantReview'

const STATUS_TABS = ['All', 'New', 'Under Review', 'Shortlisted', 'Hired', 'Rejected']

function scoreGradient(s) {
  if (s >= 80) return 'linear-gradient(90deg, #15803d, #22c55e)'
  if (s >= 60) return 'linear-gradient(90deg, #16a34a, #86efac)'
  return 'linear-gradient(90deg, #86efac, #dcfce7)'
}

function scoreColor(s) {
  if (s >= 80) return '#14532d'
  if (s >= 60) return '#166534'
  return '#15803d'
}

function SortIcon({ field, sortField, sortDir }) {
  if (sortField !== field) return <ArrowUpDown size={12} style={{ opacity: 0.35, marginLeft: 4 }} />
  return sortDir === 'asc'
    ? <ArrowUp size={12} style={{ color: 'var(--primary)', marginLeft: 4 }} />
    : <ArrowDown size={12} style={{ color: 'var(--primary)', marginLeft: 4 }} />
}

export default function Applicants() {
  const { applicants, jobs, updateApplicant, loading, error } = useApp()
  const location = useLocation()
  const [activeTab, setActiveTab]   = useState('All')
  const [search, setSearch]         = useState('')
  const [selectedJobId, setSelectedJobId] = useState(
    location.state?.jobId ? String(location.state.jobId) : 'all',
  )
  const [reviewing, setReviewing]   = useState(null)
  const [sortField, setSortField]   = useState('score')
  const [sortDir, setSortDir]       = useState('desc')
  const [toast, setToast]           = useState('')

  const selectedJobTitle =
    jobs.find(j => String(j.id) === selectedJobId)?.title ||
    (String(location.state?.jobId) === selectedJobId ? location.state?.jobTitle : '') ||
    ''

  const jobOptions = useMemo(() => {
    const fromJobs = jobs.map((job) => ({ id: String(job.id), label: job.title }))
    if (fromJobs.length) return [{ id: 'all', label: 'All Jobs' }, ...fromJobs]

    return [
      { id: 'all', label: 'All Jobs' },
      ...[...new Set(applicants.map(a => a.job))].map((label) => ({ id: label, label })),
    ]
  }, [applicants, jobs])

  function toggleSort(field) {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir(field === 'score' ? 'desc' : 'asc')
    }
  }

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  function openReview(event, applicant) {
    event.preventDefault()
    event.stopPropagation()
    setReviewing({ ...applicant })
  }

  function handleExport() {
    const header = 'Name,Email,Job,Applied,Combined Score,Final Rank,Status'
    const rows   = list.map(
      a => `"${a.name}","${a.email}","${a.job}","${a.applied}",${a.combinedScore ?? a.score ?? ''},"${a.finalRank || ''}","${a.status}"`
    )
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'applicants.csv'
    link.click()
    URL.revokeObjectURL(url)
    showToast('Applicants exported to applicants.csv')
  }

  const sourceApplicants = selectedJobId === 'all'
    ? applicants
    : applicants.filter((applicant) => String(applicant.jobId) === selectedJobId)
  const isLoading = loading
  const pageError = error

  const filtered = sourceApplicants.filter(a => {
    const tabOk    = activeTab === 'All' || a.status === activeTab
    const q        = search.toLowerCase()
    const searchOk = !q || a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)
    return tabOk && searchOk
  })

  const list = [...filtered].sort((a, b) => {
    let av = a[sortField], bv = b[sortField]
    if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase() }
    if (av < bv) return sortDir === 'asc' ? -1 : 1
    if (av > bv) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  const counts = STATUS_TABS.reduce((acc, t) => {
    acc[t] = t === 'All'
      ? sourceApplicants.length
      : sourceApplicants.filter(a => a.status === t).length
    return acc
  }, {})

  const subtitle = filtered.length === sourceApplicants.length
    ? `${sourceApplicants.length} total applicants${selectedJobId !== 'all' && selectedJobTitle ? ` for ${selectedJobTitle}` : ''}`
    : `Showing ${filtered.length} of ${sourceApplicants.length} applicants`

  return (
    <>
      <div className="page-head">
        <div>
          <h3>Applicant Management</h3>
          <p>{subtitle}</p>
        </div>
        <button className="btn btn-ghost" onClick={handleExport}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      {toast && (
        <div className="toast-banner">
          <CheckCircle size={16} /> {toast}
        </div>
      )}

      {pageError && (
        <div className="toast-banner" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
          <AlertCircle size={16} /> {pageError}
        </div>
      )}

      <div className="toolbar">
        <div className="tabs">
          {STATUS_TABS.map(t => (
            <button
              key={t}
              className={'tab' + (activeTab === t ? ' active' : '')}
              onClick={() => setActiveTab(t)}
            >
              {t} <span style={{ opacity: 0.6 }}>· {counts[t]}</span>
            </button>
          ))}
        </div>
        <div className="search toolbar-search">
          <Search size={15} />
          <input
            placeholder="Search applicants…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <label className="select" style={{ cursor: 'pointer' }}>
          <Filter size={15} />
          <select
            value={selectedJobId}
            onChange={e => setSelectedJobId(e.target.value)}
            style={{ border: 'none', outline: 'none', background: 'none', font: 'inherit', cursor: 'pointer', color: 'var(--text)' }}
          >
            {jobOptions.map(j => <option key={j.id} value={j.id}>{j.label}</option>)}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>
                  <button className="sort-head" onClick={() => toggleSort('name')}>
                    Applicant <SortIcon field="name" sortField={sortField} sortDir={sortDir} />
                  </button>
                </th>
                <th>Applied For</th>
                <th>
                  <button className="sort-head" onClick={() => toggleSort('applied')}>
                    Date <SortIcon field="applied" sortField={sortField} sortDir={sortDir} />
                  </button>
                </th>
                <th>
                  <button className="sort-head" onClick={() => toggleSort('score')}>
                    Combined Score <SortIcon field="score" sortField={sortField} sortDir={sortDir} />
                  </button>
                </th>
                <th>Final Rank</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px 16px' }}>
                    Loading applicants…
                  </td>
                </tr>
              )}
              {!isLoading && list.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px 16px' }}>
                    No applicants match the current filters.
                  </td>
                </tr>
              )}
              {list.map((a, index) => (
                <tr key={a.id}>
                  <td>
                    <Link
                      to={`/recruiter/applicants/${encodeURIComponent(applicantRouteId(a))}`}
                      className="person applicant-row-link"
                      aria-label={`Open ${a.name} details`}
                    >
                      <div className="pa" style={{ background: colorFor(a.name) }}>
                        {initials(a.name)}
                      </div>
                      <div className="pn">
                        <strong>{a.name}</strong>
                        <span>{a.email}</span>
                      </div>
                    </Link>
                  </td>
                  <td style={{ maxWidth: 200 }}>{a.job}</td>
                  <td className="muted">{a.applied}</td>
                  <td>
                    {a.score === null || a.score === undefined ? (
                      <span className="muted">—</span>
                    ) : (
                      <div className="score">
                        <div className="score-track">
                          <div
                            className="score-fill score-fill-animated"
                            style={{
                              width: a.score + '%',
                              background: scoreGradient(a.score),
                              '--score-delay': `${Math.min(index * 60, 420)}ms`,
                            }}
                          />
                        </div>
                        <span className="score-num" style={{ color: scoreColor(a.score) }}>
                          {a.score}
                        </span>
                      </div>
                    )}
                  </td>
                  <td>{a.finalRank ? `#${a.finalRank}` : <span className="muted">—</span>}</td>
                  <td>
                    <span className={'pill ' + (statusTone[a.status] || 'gray')}>
                      {a.status}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="review-btn"
                      aria-label={`Review ${a.name}`}
                      data-application-id={a.id}
                      onClick={(event) => openReview(event, a)}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {reviewing && (
        <ReviewModal
          key={reviewing.id}
          applicant={reviewing}
          onClose={() => setReviewing(null)}
          onUpdate={async (id, changes) => {
            await updateApplicant(id, changes)
            setReviewing(prev => ({ ...prev, ...changes }))
            showToast(`Status updated to "${changes.status}"`)
          }}
        />
      )}
    </>
  )
}
