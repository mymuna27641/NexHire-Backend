import { lazy, Suspense, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Briefcase, Plus, UserCheck, UserX } from 'lucide-react'
import StatCard from '../../components/recruiter/StatCard'
import { useApp } from '../../context/useApp'
import { initials } from '../../data/mockData'
import {
  computeStats,
  topRanked,
  recentActivity,
  applicationsTrend,
} from '../../api/derive'

const ReactECharts = lazy(() => import('echarts-for-react'))

const activityIcons = {
  Briefcase,
  UserCheck,
  UserX,
}

const actTone = {
  green: ['var(--success-soft)', 'var(--success)'],
  violet: ['var(--primary-soft)', 'var(--primary)'],
  blue: ['var(--info-soft)', 'var(--info)'],
  amber: ['var(--warning-soft)', 'var(--warning)'],
  red: ['var(--danger-soft)', 'var(--danger)'],
}

function ChartLoader({ height = 300 }) {
  return <div className="muted" style={{ height, display: 'grid', placeItems: 'center', fontSize: 13 }}>Loading chart...</div>
}

function buildTrendOption(trend) {
  return {
    grid: { left: 8, right: 12, top: 24, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis' },
    legend: { show: false },
    xAxis: {
      type: 'category',
      data: trend.days,
      axisLine: { lineStyle: { color: '#e7e9f2' } },
      axisLabel: { color: '#9aa0b8', fontSize: 11 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: '#f0f1f7' } },
      axisLabel: { color: '#9aa0b8', fontSize: 11 },
    },
    series: [
      {
        name: 'Applied',
        type: 'line',
        smooth: true,
        data: trend.applied,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 3, color: '#111827' },
        itemStyle: { color: '#111827' },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(17,24,39,0.12)' },
              { offset: 1, color: 'rgba(17,24,39,0)' },
            ],
          },
        },
      },
      {
        name: 'Ranked',
        type: 'line',
        smooth: true,
        data: trend.ranked,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 3, color: '#6b7280' },
        itemStyle: { color: '#6b7280' },
      },
    ],
  }
}

export default function Dashboard() {
  const { jobs, applicants, loading } = useApp()

  const displayStats = useMemo(() => computeStats(jobs, applicants), [jobs, applicants])
  const top = useMemo(() => topRanked(applicants, 5), [applicants])
  const activity = useMemo(() => recentActivity(applicants, 5), [applicants])
  const trendOption = useMemo(
    () => buildTrendOption(applicationsTrend(applicants, 7)),
    [applicants],
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h3>Welcome back 👋</h3>
          <p>Here's what's happening across your hiring pipeline today.</p>
        </div>
        <a className="btn btn-primary" href="/recruiter/jobs?create=1">
          <Plus size={16} /> New Job Post
        </a>
      </div>

      <div className="grid stat-grid" style={{ marginBottom: 18 }}>
        {displayStats.map(({ key, ...rest }) => (
          <StatCard key={key} {...rest} />
        ))}
      </div>

      <div className="grid cols-2" style={{ marginBottom: 18 }}>
        <div className="card panel">
          <div className="panel-head">
            <div>
              <h4>Applications vs Ranking</h4>
              <div className="legend">
                <span><i style={{ background: '#111827' }} /> Applied</span>
                <span><i style={{ background: '#6b7280' }} /> Ranked</span>
              </div>
            </div>
            <span className="pill violet">Last 7 days</span>
          </div>
          <Suspense fallback={<ChartLoader />}>
            <ReactECharts option={trendOption} style={{ height: 300 }} notMerge />
          </Suspense>
        </div>

        <div className="card panel">
          <div className="panel-head">
            <h4>Top Ranked</h4>
            <Link to="/recruiter/applicants" className="link">View all</Link>
          </div>
          <div>
            {top.length === 0 && (
              <p className="muted" style={{ padding: '24px 0', textAlign: 'center', fontSize: 13 }}>
                {loading ? 'Loading…' : 'No ranked candidates yet.'}
              </p>
            )}
            {top.map((r) => (
              <div
                key={r.rank}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '11px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div className={'rank ' + (r.rank <= 3 ? 'r' + r.rank : 'rn')}>
                  {r.rank}
                </div>
                <div
                  className="pa"
                  style={{
                    width: 36, height: 36, borderRadius: 10,
                    display: 'grid', placeItems: 'center',
                    fontWeight: 700, fontSize: 12,
                  }}
                >
                  {initials(r.name)}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <strong style={{ fontSize: 13.5, display: 'block' }}>
                    {r.name}
                  </strong>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {r.role}
                  </span>
                </div>
                <span className="pill green">{r.combinedScore}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card panel">
        <div className="panel-head">
          <h4>Recent Activity</h4>
          <a href="#" className="link">View log</a>
        </div>
        <div className="activity">
          {activity.length === 0 && (
            <p className="muted" style={{ padding: '24px 0', textAlign: 'center', fontSize: 13 }}>
              {loading ? 'Loading…' : 'No recent activity yet.'}
            </p>
          )}
          {activity.map((a) => {
            const Icon = activityIcons[a.icon] || Activity
            const [bg, fg] = actTone[a.tone] || actTone.blue
            return (
              <div className="act-row" key={a.id}>
                <div className="act-ico" style={{ background: bg, color: fg }}>
                  <Icon size={18} />
                </div>
                <div>
                  <p>
                    <strong>{a.who}</strong> {a.action}{' '}
                    <strong>{a.target}</strong>
                  </p>
                  <div className="t">{a.time}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

    </>
  )
}
