// Computes dashboard / analytics aggregates from normalized jobs + applicants.
// Keeps the pages free of data-shaping logic and the API free of UI concerns.

function rawDate(a) {
  const r = a?._raw || {}
  return r.created_at || r.applied_at || r.created || null
}

export function computeStats(jobs, applicants) {
  const openJobs = jobs.filter((j) => j.status === 'Open').length
  const total = applicants.length
  const ranked = applicants.filter((a) => a.score > 0).length
  const shortlisted = applicants.filter((a) => ['Shortlisted', 'Hired'].includes(a.status)).length
  const rate = total ? Math.round((shortlisted / total) * 100) : 0
  return [
    { key: 'jobs', label: 'Active Job Posts', value: String(openJobs), trend: 'live', up: true, icon: 'Briefcase', tone: 'violet' },
    { key: 'applicants', label: 'Total Applicants', value: total.toLocaleString(), trend: 'live', up: true, icon: 'Users', tone: 'blue' },
    { key: 'ranked', label: 'Ranked Candidates', value: ranked.toLocaleString(), trend: 'live', up: true, icon: 'Sparkles', tone: 'green' },
    { key: 'rate', label: 'Shortlist Rate', value: rate + '%', trend: 'live', up: rate >= 30, icon: 'TrendingUp', tone: 'amber' },
  ]
}

export function topRanked(applicants, n = 5) {
  return [...applicants]
    .filter((a) => a.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((a, i) => ({
      rank: a.finalRank || i + 1,
      name: a.name,
      role: a.job,
      combinedScore: a.combinedScore ?? a.score,
    }))
}

export function recentActivity(applicants, n = 5) {
  return [...applicants]
    .sort((a, b) => new Date(rawDate(b) || 0) - new Date(rawDate(a) || 0))
    .slice(0, n)
    .map((a, i) => ({
      id: a.id ?? i,
      who: a.name,
      action:
        a.status === 'Hired' ? 'was hired for'
          : a.status === 'Shortlisted' ? 'was shortlisted for'
          : a.status === 'Rejected' ? 'was rejected for'
            : 'applied for',
      target: a.job,
      time: a.applied,
      icon: ['Shortlisted', 'Hired'].includes(a.status) ? 'UserCheck' : a.status === 'Rejected' ? 'UserX' : 'Briefcase',
      tone: ['Shortlisted', 'Hired'].includes(a.status) ? 'green' : a.status === 'Rejected' ? 'red' : 'blue',
    }))
}

// Buckets applications over the last `days` days (daily granularity).
export function applicationsTrend(applicants, days = 7) {
  const buckets = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    buckets.push({
      key: d.toDateString(),
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      applied: 0,
      ranked: 0,
    })
  }
  const idx = Object.fromEntries(buckets.map((b, i) => [b.key, i]))
  applicants.forEach((a) => {
    const dt = rawDate(a)
    if (!dt) return
    const d = new Date(dt)
    if (Number.isNaN(d.getTime())) return
    d.setHours(0, 0, 0, 0)
    const k = d.toDateString()
    if (k in idx) {
      buckets[idx[k]].applied++
      if (a.score > 0) buckets[idx[k]].ranked++
    }
  })
  return {
    days: buckets.map((b) => b.label),
    applied: buckets.map((b) => b.applied),
    ranked: buckets.map((b) => b.ranked),
  }
}

export function funnelData(applicants) {
  const total = applicants.length
  const reviewed = applicants.filter((a) =>
    ['Under Review', 'Shortlisted', 'Hired', 'Rejected'].includes(a.status),
  ).length
  const scored = applicants.filter((a) => a.score > 0).length
  const shortlisted = applicants.filter((a) => ['Shortlisted', 'Hired'].includes(a.status)).length
  return [
    { stage: 'Applied', value: total },
    { stage: 'Reviewed', value: reviewed },
    { stage: 'AI Scored', value: scored },
    { stage: 'Shortlisted', value: shortlisted },
  ]
}

export function scoreDistribution(applicants) {
  const labels = ['0-40', '41-60', '61-75', '76-85', '86-100']
  const values = [0, 0, 0, 0, 0]
  applicants
    .filter((a) => a.score > 0)
    .forEach((a) => {
      const s = a.score
      if (s <= 40) values[0]++
      else if (s <= 60) values[1]++
      else if (s <= 75) values[2]++
      else if (s <= 85) values[3]++
      else values[4]++
    })
  return { labels, values }
}

export function statusMix(applicants) {
  const order = ['New', 'Under Review', 'Shortlisted', 'Hired', 'Rejected']
  return order
    .map((s) => ({ name: s, value: applicants.filter((a) => a.status === s).length }))
    .filter((x) => x.value > 0)
}
