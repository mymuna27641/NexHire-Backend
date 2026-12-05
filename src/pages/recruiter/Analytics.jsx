import { lazy, Suspense, useMemo, useState } from 'react'
import { Calendar, Download, ChevronDown } from 'lucide-react'
import { useApp } from '../../context/useApp'
import {
  applicationsTrend,
  funnelData,
  scoreDistribution,
  statusMix,
} from '../../api/derive'

const ReactECharts = lazy(() => import('echarts-for-react'))

const palette = ['#14532d', '#15803d', '#16a34a', '#22c55e', '#86efac']

const PERIODS = [
  { value: '7d', label: 'Last 7 days', days: 7 },
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '90d', label: 'Last 90 days', days: 90 },
]

const GRANULARITY = { '7d': 'Daily', '30d': 'Daily', '90d': 'Daily' }

function cssVar(name, fallback) {
  if (typeof window === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function makeBarOption(data) {
  return {
    grid: { left: 8, right: 12, top: 20, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: data.days,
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
    series: [{
      name: 'Applications',
      type: 'bar',
      data: data.applied,
      barMaxWidth: 22,
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#15803d' },
            { offset: 1, color: '#86efac' },
          ],
        },
      },
    }],
  }
}

function makeScoreOption(buckets) {
  return {
    grid: { left: 8, right: 12, top: 20, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: buckets.labels,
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
    series: [{
      type: 'bar',
      data: buckets.values,
      barWidth: 30,
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
        color: (p) => palette[p.dataIndex % palette.length],
      },
    }],
  }
}

function makeSourceOption(mix) {
  const isDark =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
  const sliceBorder = isDark ? cssVar('--bg-surface', '#151716') : '#fff'

  return {
    tooltip: { trigger: 'item' },
    legend: { show: false },
    series: [{
      type: 'pie',
      radius: ['58%', '82%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderColor: sliceBorder,
        borderWidth: isDark ? 2 : 3,
        shadowBlur: isDark ? 14 : 0,
        shadowColor: isDark ? 'rgba(34, 197, 94, 0.24)' : 'transparent',
      },
      label: { show: false },
      data: mix.map((s, i) => ({
        ...s,
        itemStyle: { color: palette[i % palette.length] },
      })),
    }],
  }
}

function ChartLoader({ height }) {
  return <div className="muted" style={{ height, display: 'grid', placeItems: 'center', fontSize: 13 }}>Loading chart...</div>
}

export default function Analytics() {
  const { applicants, loading } = useApp()
  const [period, setPeriod] = useState('30d')

  const days = PERIODS.find((p) => p.value === period)?.days || 30

  const funnel = useMemo(() => funnelData(applicants), [applicants])
  const buckets = useMemo(() => scoreDistribution(applicants), [applicants])
  const mix = useMemo(() => statusMix(applicants), [applicants])
  const barOption = useMemo(
    () => makeBarOption(applicationsTrend(applicants, days)),
    [applicants, days],
  )
  const scoreOption = useMemo(() => makeScoreOption(buckets), [buckets])
  const sourceOption = useMemo(() => makeSourceOption(mix), [mix])

  const maxFunnel = funnel[0]?.value || 0
  const conversionRate = maxFunnel
    ? ((funnel[funnel.length - 1].value / maxFunnel) * 100).toFixed(1) + '%'
    : '0%'
  const scoredCount = funnel[2]?.value || 0

  const empty = !loading && applicants.length === 0

  return (
    <>
      <div className="page-head">
        <div>
          <h3>Analytics</h3>
          <p>Hiring funnel, application status mix and AI score distribution</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
            <Calendar size={15} />
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              style={{ border: 'none', outline: 'none', background: 'none', font: 'inherit', cursor: 'pointer', color: 'var(--text)' }}
            >
              {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <ChevronDown size={14} />
          </label>
          <button
            className="btn btn-ghost"
            disabled
            title="Analytics report download is not available in the current backend."
            style={{ opacity: 0.62 }}
          >
            <Download size={15} />
            Report unavailable
          </button>
        </div>
      </div>

      {empty && (
        <div className="toast-banner" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
          No applications yet — analytics will populate as candidates apply.
        </div>
      )}

      <div className="grid cols-2" style={{ marginBottom: 18 }}>
        <div className="card panel">
          <div className="panel-head">
            <h4>Applications Received</h4>
            <span className="pill violet">{GRANULARITY[period]}</span>
          </div>
          <Suspense fallback={<ChartLoader height={290} />}>
            <ReactECharts option={barOption} style={{ height: 290 }} notMerge />
          </Suspense>
        </div>

        <div className="card panel">
          <div className="panel-head">
            <h4>Status Breakdown</h4>
          </div>
          {mix.length === 0 ? (
            <p className="muted" style={{ padding: '60px 0', textAlign: 'center', fontSize: 13 }}>
              No applications to break down yet.
            </p>
          ) : (
            <>
              <Suspense fallback={<ChartLoader height={220} />}>
                <ReactECharts option={sourceOption} style={{ height: 220 }} notMerge />
              </Suspense>
              <div className="legend" style={{ justifyContent: 'center' }}>
                {mix.map((s, i) => (
                  <span key={s.name}>
                    <i style={{ background: palette[i % palette.length] }} />
                    {s.name} · {s.value}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid cols-2-even">
        <div className="card panel">
          <div className="panel-head">
            <h4>Hiring Funnel</h4>
            <span className="pill green">{conversionRate} conversion</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
            {funnel.map((f, i) => (
              <div key={f.stage}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <strong>{f.stage}</strong>
                  <span className="muted">
                    {f.value.toLocaleString()} · {maxFunnel ? Math.round((f.value / maxFunnel) * 100) : 0}%
                  </span>
                </div>
                <div className="score-track" style={{ height: 12 }}>
                  <div
                    className="score-fill"
                    style={{
                      width: (maxFunnel ? (f.value / maxFunnel) * 100 : 0) + '%',
                      background: palette[i % palette.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card panel">
          <div className="panel-head">
            <h4>Combined Score Distribution</h4>
            <span className="pill blue">{scoredCount.toLocaleString()} scored</span>
          </div>
          <Suspense fallback={<ChartLoader height={280} />}>
            <ReactECharts option={scoreOption} style={{ height: 280 }} notMerge />
          </Suspense>
        </div>
      </div>
    </>
  )
}
