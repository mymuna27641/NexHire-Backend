import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Sparkles, FileText, Brain, ChevronDown, RefreshCw, CheckCircle, AlertCircle, X } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { isDemoSession } from '../../auth/demoAuth'
import {
  combinedLeaderboard,
  cvLeaderboard,
  iqLeaderboard,
  iqResult,
  rankingDashboard,
  topApplicants,
} from '../../api/rankingsApi'
import { unwrapList } from '../../api/client'
import { matchFromScore, normalizeRankingEntry } from '../../api/normalize'
import { matchTone, colorFor, initials } from '../../data/mockData'

const MATCH_OPTIONS = ['All Matches', 'Excellent', 'Strong', 'Good', 'Fair']

const scoreFrom = (...values) => {
  for (const value of values) {
    if (value === 0) return 0
    if (value !== undefined && value !== null && value !== '' && !Number.isNaN(Number(value))) {
      return Math.round(Number(value))
    }
  }
  return 0
}

function normalizeCVLeaderboardEntry(entry = {}, job = {}) {
  const role = typeof job === 'string' ? job : job.title || ''
  const base = normalizeRankingEntry(entry, role)
  const upload = entry.cv_upload || entry.upload || {}
  const cv = scoreFrom(
    entry.cv_score,
    entry.cv_match_score,
    entry.score,
    entry.percentage,
    entry.total_score,
    base.cv,
    base.combinedScore,
  )

  return {
    ...base,
    id: base.id || entry.upload_id || upload.id || entry.id,
    uploadId: entry.upload_id || entry.cv_upload_id || upload.id || entry.result_id || null,
    jobId:
      base.jobId ??
      (typeof upload.job === 'object' ? upload.job.id ?? upload.job.pk : upload.job) ??
      (typeof job === 'object' ? job.id : null),
    cv,
    combinedScore: cv || base.combinedScore,
    rank: entry.rank || base.rank,
    match: matchFromScore(cv || base.combinedScore),
  }
}

const isPlaceholderCandidate = (name) =>
  !name || ['candidate', 'unknown applicant'].includes(String(name).trim().toLowerCase())

function resolveCVApplicantNames(cvRows, combinedRows, applicants) {
  const candidates = []
  const seen = new Set()

  const addCandidate = (candidate) => {
    if (
      !candidate ||
      isPlaceholderCandidate(candidate.name) ||
      candidate.jobId === null ||
      candidate.jobId === undefined
    ) return

    const identity = candidate.applicantId ?? candidate.email ?? candidate.name
    const key = `${candidate.jobId}:${identity}`
    if (seen.has(key)) return
    seen.add(key)
    candidates.push(candidate)
  }

  combinedRows.forEach(addCandidate)
  applicants.forEach((applicant) => addCandidate({
    applicantId:
      applicant._raw?.applicant_id ??
      (typeof applicant._raw?.applicant === 'object'
        ? applicant._raw.applicant.id ?? applicant._raw.applicant.pk
        : applicant._raw?.applicant),
    email: applicant.email,
    jobId: applicant.jobId,
    name: applicant.name,
    cv: applicant.cv,
  }))

  const used = new Set()

  return cvRows
    .slice()
    .sort((a, b) => (a.rank || Number.MAX_SAFE_INTEGER) - (b.rank || Number.MAX_SAFE_INTEGER))
    .map((row) => {
      if (!isPlaceholderCandidate(row.name)) return row

      const availableForJob = candidates.filter((candidate) => {
        const identity = `${candidate.jobId}:${candidate.applicantId ?? candidate.email ?? candidate.name}`
        return String(candidate.jobId) === String(row.jobId) && !used.has(identity)
      })
      const sameScore = availableForJob.filter(
        (candidate) => Number(candidate.cv) === Number(row.cv),
      )

      let match = sameScore.length === 1 ? sameScore[0] : null

      if (!match && sameScore.length > 1) {
        match = sameScore
          .slice()
          .sort((a, b) => String(a.name).localeCompare(String(b.name)))[0]
      }

      if (!match) {
        const rankedForJob = availableForJob
          .slice()
          .sort((a, b) => Number(b.cv || 0) - Number(a.cv || 0))
        match = rankedForJob[0] || null
      }

      if (!match) return row

      const identity = `${match.jobId}:${match.applicantId ?? match.email ?? match.name}`
      used.add(identity)
      return {
        ...row,
        applicantId: match.applicantId ?? row.applicantId,
        email: match.email || row.email,
        name: match.name,
      }
    })
}

const unwrapObject = (data) =>
  data?.data || data?.dashboard || data?.summary || data?.stats || data || {}

const unwrapRankingList = (data) =>
  unwrapList(data).length
    ? unwrapList(data)
    : data?.top_applicants ||
      data?.applicants ||
      data?.rankings ||
      data?.leaderboard ||
      data?.data?.top_applicants ||
      data?.data?.applicants ||
      data?.data?.results ||
      []

function demoRankingRows(applicants, jobFilter) {
  return applicants
    .filter((applicant) => jobFilter === 'all' || String(applicant.jobId) === String(jobFilter))
    .map((applicant, index) => {
      const combinedScore = scoreFrom(applicant.combinedScore, applicant.score)
      return {
        id: applicant.id,
        applicantId: applicant._raw?.applicant?.id,
        email: applicant.email,
        jobId: applicant.jobId,
        testId: `demo-iq-${applicant.id}`,
        uploadId: applicant._raw?.cv_upload_id,
        name: applicant.name,
        role: applicant.job,
        cv: scoreFrom(applicant.cv),
        iq: scoreFrom(applicant.iq),
        combinedScore,
        finalRank: applicant.finalRank || index + 1,
        rank: applicant.finalRank || index + 1,
        match: matchFromScore(combinedScore),
        raw: applicant._raw,
      }
    })
    .sort((a, b) => b.combinedScore - a.combinedScore)
}

function demoDashboardRows(jobs, rows, jobFilter) {
  const targetJobs = jobFilter === 'all'
    ? jobs
    : jobs.filter((job) => String(job.id) === String(jobFilter))

  return targetJobs.map((job) => {
    const jobRows = rows.filter((row) => String(row.jobId) === String(job.id))
    const average = jobRows.length
      ? Math.round(jobRows.reduce((sum, row) => sum + row.combinedScore, 0) / jobRows.length)
      : 0
    const cvAverage = jobRows.length
      ? Math.round(jobRows.reduce((sum, row) => sum + row.cv, 0) / jobRows.length)
      : 0
    const iqAverage = jobRows.length
      ? Math.round(jobRows.reduce((sum, row) => sum + row.iq, 0) / jobRows.length)
      : 0

    return {
      jobId: job.id,
      jobTitle: job.title,
      ranked: jobRows.length,
      average,
      topScore: Math.max(0, ...jobRows.map((row) => row.combinedScore)),
      cvAverage,
      iqAverage,
    }
  })
}

function normalizeRankingDashboard(data = {}, job = {}) {
  const payload = unwrapObject(data)
  const ranked = scoreFrom(
    payload.ranked_applicants,
    payload.ranked_count,
    payload.total_ranked,
    payload.total_applicants,
    payload.applicants_count,
    payload.count,
  )
  const average = scoreFrom(
    payload.average_score,
    payload.avg_score,
    payload.mean_score,
  )
  const topScore = scoreFrom(
    payload.top_score,
    payload.highest_score,
    payload.best_score,
    payload.max_score,
  )

  return {
    jobId: job.id,
    jobTitle: job.title,
    ranked,
    average,
    topScore,
    cvAverage: scoreFrom(payload.cv_average, payload.avg_cv, payload.average_cv_score),
    iqAverage: scoreFrom(payload.iq_average, payload.avg_iq, payload.average_iq_score),
    raw: payload,
  }
}

function normalizeTopApplicantEntry(entry = {}, role = '') {
  const base = normalizeRankingEntry(entry, role)
  const combinedScore = scoreFrom(
    entry.combined_score,
    entry.combinedScore,
    entry.total_score,
    entry.score,
    base.combinedScore,
  )

  return {
    ...base,
    combinedScore,
    cv: scoreFrom(entry.cv_score, entry.cv_match_score, base.cv),
    iq: scoreFrom(entry.iq_score, entry.iq_test_score, base.iq),
    finalRank: scoreFrom(entry.final_rank, entry.finalRank, base.finalRank),
    rank: scoreFrom(entry.final_rank, entry.finalRank, base.rank),
    match: matchFromScore(combinedScore),
  }
}

export default function AIRankings() {
  const { jobs, applicants } = useApp()
  const [jobFilter, setJobFilter] = useState('all') // 'all' or a job id
  const [matchFilter, setMatchFilter] = useState('All Matches')
  const [rows, setRows] = useState([])
  const [dashboardRows, setDashboardRows] = useState([])
  const [topRows, setTopRows] = useState([])
  const [cvRows, setCvRows] = useState([])
  const [iqRows, setIqRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [resultLoading, setResultLoading] = useState(false)
  const [selectedResult, setSelectedResult] = useState(null)
  const [error, setError] = useState('')
  const [rerunning, setRerunning] = useState(false)
  const [justUpdated, setJustUpdated] = useState(false)

  const load = useCallback(async () => {
    if (jobs.length === 0) {
      setRows([])
      setDashboardRows([])
      setTopRows([])
      setCvRows([])
      setIqRows([])
      return
    }
    setLoading(true)
    setError('')
    if (isDemoSession()) {
      const demoRows = demoRankingRows(applicants, jobFilter)
      setDashboardRows(demoDashboardRows(jobs, demoRows, jobFilter))
      setTopRows(demoRows.slice(0, 5))
      setRows(demoRows)
      setCvRows(demoRows)
      setIqRows(demoRows)
      setLoading(false)
      return
    }

    try {
      const targets =
        jobFilter === 'all'
          ? jobs
          : jobs.filter((j) => String(j.id) === String(jobFilter))

      const [dashboardResults, topResults, combinedResults, cvResults, iqResults] = await Promise.all([
        Promise.all(
          targets.map(async (j) => {
            try {
              const data = await rankingDashboard(j.id)
              return normalizeRankingDashboard(data, j)
            } catch {
              return null
            }
          }),
        ),
        Promise.all(
          targets.map(async (j) => {
            try {
              const data = await topApplicants(j.id, { limit: 5 })
              return unwrapRankingList(data).map((e) => normalizeTopApplicantEntry(e, j.title))
            } catch {
              return []
            }
          }),
        ),
        Promise.all(
          targets.map(async (j) => {
            try {
              const data = await combinedLeaderboard(j.id)
              return unwrapList(data).map((e) => normalizeRankingEntry(e, j.title))
            } catch {
              return [] // a job with no IQ-test data yet
            }
          }),
        ),
        Promise.all(
          targets.map(async (j) => {
            try {
              const data = await cvLeaderboard(j.id)
              return unwrapList(data).map((e) => normalizeCVLeaderboardEntry(e, j))
            } catch {
              return []
            }
          }),
        ),
        Promise.all(
          targets.map(async (j) => {
            try {
              const data = await iqLeaderboard(j.id)
              return unwrapList(data).map((e) => normalizeRankingEntry(e, j.title))
            } catch {
              return []
            }
          }),
        ),
      ])
      const combinedRows = combinedResults.flat()
      const cvRows = resolveCVApplicantNames(cvResults.flat(), combinedRows, applicants)

      setDashboardRows(dashboardResults.filter(Boolean))
      setTopRows(topResults.flat().sort((a, b) => b.combinedScore - a.combinedScore))
      setRows(combinedRows.sort((a, b) => b.combinedScore - a.combinedScore))
      setCvRows(cvRows.sort((a, b) => b.cv - a.cv))
      setIqRows(iqResults.flat().sort((a, b) => b.iq - a.iq))
    } catch (e) {
      setError(e.message || 'Failed to load rankings.')
    } finally {
      setLoading(false)
    }
  }, [applicants, jobs, jobFilter])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  function rerun() {
    if (rerunning) return
    setRerunning(true)
    load().finally(() => {
      setRerunning(false)
      setJustUpdated(true)
      setTimeout(() => setJustUpdated(false), 2500)
    })
  }

  async function openIQResult(row) {
    if (!row.testId) {
      setError('This leaderboard row does not include an IQ test id yet.')
      return
    }

    if (isDemoSession()) {
      setSelectedResult({
        row,
        data: {
          total_score: row.iq,
          status: 'Completed',
          correct_answers: Math.round((row.iq / 100) * 10),
          total_questions: 10,
        },
      })
      return
    }

    setResultLoading(true)
    setError('')
    try {
      const data = await iqResult(row.testId)
      setSelectedResult({ row, data: data?.data || data || {} })
    } catch (e) {
      setError(e.message || 'Failed to load IQ test result.')
    } finally {
      setResultLoading(false)
    }
  }

  const filtered = rows
    .filter((r) => matchFilter === 'All Matches' || r.match === matchFilter)
    .map((r, i) => ({ ...r, rank: r.finalRank || r.rank || i + 1 }))

  const podium = filtered.slice(0, 3)
  const topFiltered = topRows
    .filter((r) => matchFilter === 'All Matches' || r.match === matchFilter)
    .map((row, index) => ({ ...row, rank: row.finalRank || row.rank || index + 1 }))
    .slice(0, 10)
  const cvFiltered = cvRows.map((row, index) => ({ ...row, rank: index + 1 }))
  const iqFiltered = iqRows.map((row, index) => ({ ...row, rank: index + 1 }))
  const dashboardCards = useMemo(() => {
    const rankedTotal = dashboardRows.reduce((sum, row) => sum + row.ranked, 0)
    const averageValues = dashboardRows.map((row) => row.average).filter(Boolean)
    const cvAverageValues = dashboardRows.map((row) => row.cvAverage).filter(Boolean)
    const iqAverageValues = dashboardRows.map((row) => row.iqAverage).filter(Boolean)
    const topScore = Math.max(
      0,
      ...dashboardRows.map((row) => row.topScore),
      ...topRows.map((row) => row.combinedScore),
    )
    const avgScore = averageValues.length
      ? Math.round(averageValues.reduce((sum, value) => sum + value, 0) / averageValues.length)
      : rows.length
        ? Math.round(rows.reduce((sum, row) => sum + row.combinedScore, 0) / rows.length)
        : 0
    const cvAvg = cvAverageValues.length
      ? Math.round(cvAverageValues.reduce((sum, value) => sum + value, 0) / cvAverageValues.length)
      : cvRows.length
        ? Math.round(cvRows.reduce((sum, row) => sum + row.cv, 0) / cvRows.length)
        : 0
    const iqAvg = iqAverageValues.length
      ? Math.round(iqAverageValues.reduce((sum, value) => sum + value, 0) / iqAverageValues.length)
      : iqRows.length
        ? Math.round(iqRows.reduce((sum, row) => sum + row.iq, 0) / iqRows.length)
        : 0

    return [
      { label: 'Ranking Dashboard', value: dashboardRows.length || '—', note: 'job dashboards' },
      { label: 'Ranked Applicants', value: rankedTotal || rows.length || '—', note: 'dashboard total' },
      { label: 'Average Score', value: avgScore ? `${avgScore}%` : '—', note: 'combined_score average' },
      { label: 'Top Score', value: topScore ? `${topScore}%` : '—', note: 'best applicant' },
      { label: 'Avg CV', value: cvAvg ? `${cvAvg}%` : '—', note: 'CV analysis' },
      { label: 'Avg IQ', value: iqAvg ? `${iqAvg}%` : '—', note: 'IQ test' },
    ]
  }, [cvRows, dashboardRows, iqRows, rows, topRows])

  return (
    <div className="ai-rankings-page">
      <div className="page-head">
        <div>
          <h3>Applicants Leaderboard</h3>
        </div>
        <button
          className="btn btn-primary"
          onClick={rerun}
          disabled={rerunning || jobs.length === 0}
          style={{ opacity: rerunning ? 0.75 : 1 }}
        >
          <RefreshCw size={15} style={rerunning ? { animation: 'spin 0.8s linear infinite' } : {}} />
          {rerunning ? 'Refreshing…' : 'Refresh Ranking'}
        </button>
      </div>

      {justUpdated && (
        <div className="toast-banner">
          <CheckCircle size={16} />
          Rankings refreshed.
        </div>
      )}

      {error && (
        <div className="toast-banner" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {resultLoading && (
        <div className="toast-banner">
          <RefreshCw size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> Loading IQ result…
        </div>
      )}

      <div className="toolbar">
        <label className="select" style={{ cursor: 'pointer' }}>
          <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>Job:</span>
          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            style={{ border: 'none', outline: 'none', background: 'none', font: 'inherit', cursor: 'pointer', color: 'var(--text)' }}
          >
            <option value="all">All Jobs</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>

        <label className="select" style={{ cursor: 'pointer' }}>
          <Sparkles size={14} />
          <select
            value={matchFilter}
            onChange={(e) => setMatchFilter(e.target.value)}
            style={{ border: 'none', outline: 'none', background: 'none', font: 'inherit', cursor: 'pointer', color: 'var(--text)' }}
          >
            {MATCH_OPTIONS.map((m) => <option key={m}>{m}</option>)}
          </select>
          <ChevronDown size={14} />
        </label>

        <span className="muted" style={{ fontSize: 13, marginLeft: 'auto' }}>
          {filtered.length} candidate{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="grid stat-grid" style={{ marginBottom: 18 }}>
        {dashboardCards.map((card) => (
          <div className="card panel" key={card.label}>
            <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
              {card.label}
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text)' }}>
              {card.value}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
              {card.note}
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="panel-head" style={{ padding: '18px 20px 0' }}>
          <div>
            <h4>Top Applicants</h4>
            <p className="muted" style={{ fontSize: 12.5 }}>Uses the backend top applicants ranking endpoint.</p>
          </div>
          <span className="pill violet">{topFiltered.length} results</span>
        </div>
        <div className="table-wrap" style={{ marginTop: 6 }}>
          <table>
            <thead>
              <tr>
                <th>Final Rank</th>
                <th>Candidate</th>
                <th>Job</th>
                <th>CV Score</th>
                <th>IQ Score</th>
                <th>Combined Score</th>
                <th>Match</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 16px' }}>
                    Loading top applicants…
                  </td>
                </tr>
              )}
              {!loading && topFiltered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 16px' }}>
                    No top applicants returned yet.
                  </td>
                </tr>
              )}
              {!loading && topFiltered.map((r) => (
                <tr key={`${r.rank}-${r.name}-${r.id}`}>
                  <td>
                    <div className={'rank ' + (r.rank <= 3 ? 'r' + r.rank : 'rn')}>
                      {r.rank}
                    </div>
                  </td>
                  <td>
                    <div className="person">
                      <div className="pa" style={{ background: colorFor(r.name) }}>
                        {initials(r.name)}
                      </div>
                      <div className="pn">
                        <strong>{r.name}</strong>
                        <span>Top applicant</span>
                      </div>
                    </div>
                  </td>
                  <td>{r.role}</td>
                  <td>{r.cv ? <Bar value={r.cv} /> : <span className="muted">—</span>}</td>
                  <td>{r.iq ? <Bar value={r.iq} /> : <span className="muted">—</span>}</td>
                  <td>
                    <strong style={{ fontSize: 15 }}>{r.combinedScore || '—'}</strong>
                  </td>
                  <td>
                    <span className={'pill ' + (matchTone[r.match] || 'gray')}>{r.match}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {loading ? (
        <div className="card panel" style={{ textAlign: 'center', padding: '56px 0' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading rankings…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card panel" style={{ textAlign: 'center', padding: '56px 0' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {jobs.length === 0
              ? 'Post a job and collect IQ-test results to see rankings.'
              : 'No ranked candidates for the selected filters yet.'}
          </p>
        </div>
      ) : (
        <>
          {/* Podium — top 1, 2, or 3 */}
          <div className="grid podium-grid" style={{ marginBottom: 18 }}>
            {podium.map((r) => (
              <div className="card panel" key={r.rank + r.name} style={{ textAlign: 'center' }}>
                <div
                  className={'rank r' + r.rank}
                  style={{ width: 40, height: 40, margin: '0 auto 12px', borderRadius: 12 }}
                >
                  {r.rank}
                </div>
                <div
                  style={{
                    width: 58, height: 58, borderRadius: 16, margin: '0 auto 10px',
                    display: 'grid', placeItems: 'center', color: '#fff',
                    fontWeight: 700, fontSize: 18, background: colorFor(r.name),
                  }}
                >
                  {initials(r.name)}
                </div>
                <strong style={{ fontSize: 15 }}>{r.name}</strong>
                <div className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
                  {r.role}
                </div>
                <div
                  style={{
                    display: 'flex', justifyContent: 'center', gap: 18,
                    paddingTop: 12, borderTop: '1px solid var(--border)',
                  }}
                >
                  <Metric icon={<FileText size={13} />} label="CV" value={r.cv || '—'} />
                  <Metric icon={<Brain size={13} />} label="IQ" value={r.iq || '—'} />
                  <Metric label="Combined" value={r.combinedScore} big />
                </div>
              </div>
            ))}
          </div>

          {/* Full leaderboard — all filtered candidates */}
          <div className="card">
            <div className="panel-head" style={{ padding: '18px 20px 0' }}>
              <h4>Full Leaderboard</h4>
              <span className="pill violet">{filtered.length} candidates</span>
            </div>
            <div className="table-wrap" style={{ marginTop: 6 }}>
              <table>
                <thead>
                  <tr>
                    <th>Final Rank</th>
                    <th>Candidate</th>
                    <th>CV Score</th>
                    <th>IQ Score</th>
                    <th>Combined Score</th>
                    <th>Match</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.rank + r.name}>
                      <td>
                        <div className={'rank ' + (r.rank <= 3 ? 'r' + r.rank : 'rn')}>
                          {r.rank}
                        </div>
                      </td>
                      <td>
                        <div className="person">
                          <div className="pa" style={{ background: colorFor(r.name) }}>
                            {initials(r.name)}
                          </div>
                          <div className="pn">
                            <strong>{r.name}</strong>
                            <span>{r.role}</span>
                          </div>
                        </div>
                      </td>
                      <td>{r.cv ? <Bar value={r.cv} /> : <span className="muted">—</span>}</td>
                      <td>{r.iq ? <Bar value={r.iq} /> : <span className="muted">—</span>}</td>
                      <td>
                        <strong style={{ fontSize: 15 }}>{r.combinedScore}</strong>
                      </td>
                      <td>
                        <span className={'pill ' + (matchTone[r.match] || 'gray')}>{r.match}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <div className="card" style={{ marginTop: 18 }}>
        <div className="panel-head" style={{ padding: '18px 20px 0' }}>
          <div>
            <h4>CV Analysis Leaderboard</h4>
            <p className="muted" style={{ fontSize: 12.5 }}>Raw CV ranking from the backend endpoint.</p>
          </div>
          <span className="pill green">{cvFiltered.length} results</span>
        </div>
        <div className="table-wrap" style={{ marginTop: 6 }}>
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Candidate</th>
                <th>Job</th>
                <th>CV Score</th>
                <th>Match</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 16px' }}>
                    Loading CV leaderboard…
                  </td>
                </tr>
              )}
              {!loading && cvFiltered.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 16px' }}>
                    No CV leaderboard rows yet.
                  </td>
                </tr>
              )}
              {!loading && cvFiltered.map((r) => (
                <tr key={`${r.rank}-${r.name}-${r.uploadId || r.id}`}>
                  <td>
                    <div className={'rank ' + (r.rank <= 3 ? 'r' + r.rank : 'rn')}>
                      {r.rank}
                    </div>
                  </td>
                  <td>
                    <div className="person">
                      <div className="pa" style={{ background: colorFor(r.name) }}>
                        {initials(r.name)}
                      </div>
                      <div className="pn">
                        <strong>{r.name}</strong>
                        <span>{r.uploadId ? `Upload #${r.uploadId}` : 'CV analysis'}</span>
                      </div>
                    </div>
                  </td>
                  <td>{r.role}</td>
                  <td>{r.cv ? <Bar value={r.cv} /> : <span className="muted">—</span>}</td>
                  <td>
                    <span className={'pill ' + (matchTone[r.match] || 'gray')}>{r.match}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="panel-head" style={{ padding: '18px 20px 0' }}>
          <div>
            <h4>Job IQ Leaderboard</h4>
            <p className="muted" style={{ fontSize: 12.5 }}>Raw IQ-test ranking from the backend endpoint.</p>
          </div>
          <span className="pill blue">{iqFiltered.length} results</span>
        </div>
        <div className="table-wrap" style={{ marginTop: 6 }}>
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Candidate</th>
                <th>Job</th>
                <th>IQ Score</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 16px' }}>
                    Loading IQ leaderboard…
                  </td>
                </tr>
              )}
              {!loading && iqFiltered.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '28px 16px' }}>
                    No IQ leaderboard rows yet.
                  </td>
                </tr>
              )}
              {!loading && iqFiltered.map((r) => (
                <tr key={`${r.rank}-${r.name}-${r.testId || r.id}`}>
                  <td>
                    <div className={'rank ' + (r.rank <= 3 ? 'r' + r.rank : 'rn')}>
                      {r.rank}
                    </div>
                  </td>
                  <td>
                    <div className="person">
                      <div className="pa" style={{ background: colorFor(r.name) }}>
                        {initials(r.name)}
                      </div>
                      <div className="pn">
                        <strong>{r.name}</strong>
                        <span>{r.testId ? `Test #${r.testId}` : 'No test id'}</span>
                      </div>
                    </div>
                  </td>
                  <td>{r.role}</td>
                  <td>{r.iq ? <Bar value={r.iq} /> : <span className="muted">—</span>}</td>
                  <td>
                    <button className="review-btn" onClick={() => openIQResult(r)} disabled={!r.testId || resultLoading}>
                      View Result
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedResult && (
        <IQResultModal
          result={selectedResult}
          onClose={() => setSelectedResult(null)}
        />
      )}
    </div>
  )
}

function IQResultModal({ result, onClose }) {
  const data = result.data || {}
  const score = data.total_score ?? data.score ?? data.percentage ?? result.row.iq ?? '—'
  const status = data.status || data.result_status || 'Completed'
  const correct = data.correct_answers ?? data.correct ?? data.correct_count
  const total = data.total_questions ?? data.questions_count ?? data.total

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <h3 style={{ fontSize: 17, marginBottom: 2 }}>IQ Test Result</h3>
            <p>{result.row.name} · {result.row.role}</p>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="review-grid">
            <div className="review-item">
              <div className="review-label">Score</div>
              <div className="review-val">{score}%</div>
            </div>
            <div className="review-item">
              <div className="review-label">Status</div>
              <div className="review-val">{status}</div>
            </div>
            {correct !== undefined && (
              <div className="review-item">
                <div className="review-label">Correct</div>
                <div className="review-val">{correct}{total ? ` / ${total}` : ''}</div>
              </div>
            )}
            {data.created_at && (
              <div className="review-item">
                <div className="review-label">Taken</div>
                <div className="review-val">{new Date(data.created_at).toLocaleString()}</div>
              </div>
            )}
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

function Metric({ icon, label, value, big }) {
  return (
    <div>
      <div style={{ fontSize: big ? 20 : 16, fontWeight: 750, color: big ? 'var(--primary)' : 'var(--text)' }}>
        {value}
      </div>
      <div className="muted" style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {icon} {label}
      </div>
    </div>
  )
}

function Bar({ value }) {
  const barRef = useRef(null)
  const [hasArrived, setHasArrived] = useState(() => {
    if (typeof window === 'undefined') return false
    return (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
  })

  useEffect(() => {
    if (hasArrived) return undefined

    const node = barRef.current
    if (!node) return undefined

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setHasArrived(true)
        observer.disconnect()
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.3 },
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [hasArrived])

  return (
    <div className="score" ref={barRef}>
      <div className="score-track">
        <div
          className={`score-fill score-fill-animated ${hasArrived ? 'score-fill-visible' : 'score-fill-deferred'}`}
          style={{ width: value + '%' }}
        />
      </div>
      <span className="score-num">{value}</span>
    </div>
  )
}
