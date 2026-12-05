import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'

const statIcons = {
  Briefcase,
  Sparkles,
  TrendingUp,
  Users,
}

const toneBg = {
  violet: 'var(--primary-soft)',
  blue: 'var(--info-soft)',
  green: 'var(--success-soft)',
  amber: 'var(--warning-soft)',
  red: 'var(--danger-soft)',
}
const toneFg = {
  violet: 'var(--primary)',
  blue: 'var(--info)',
  green: 'var(--success)',
  amber: 'var(--warning)',
  red: 'var(--danger)',
}

export default function StatCard({ label, value, trend, up, icon, tone = 'violet' }) {
  const Icon = statIcons[icon] || Activity
  return (
    <div className="card stat">
      <div className="stat-top">
        <div
          className="stat-ico"
          style={{ background: toneBg[tone], color: toneFg[tone] }}
        >
          <Icon size={22} />
        </div>
        <span className={'trend ' + (up ? 'up' : 'down')}>
          {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {trend}
        </span>
      </div>
      <div>
        <div className="stat-val">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  )
}
