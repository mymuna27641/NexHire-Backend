import { Link, NavLink } from 'react-router-dom'
import nexHireLogo from '../../assets/nexhire-logo.svg'
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Sparkles,
  BarChart3,
  LogOut,
  Settings,
  X,
} from 'lucide-react'

const nav = [
  { to: '/recruiter/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/recruiter/jobs', label: 'Job Postings', icon: Briefcase },
  { to: '/recruiter/applicants', label: 'Applicants', icon: Users },
  { to: '/recruiter/rankings', label: 'Applicants Leaderboard', icon: Sparkles },
  { to: '/recruiter/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/recruiter/profile', label: 'Profile', icon: Settings },
]

function initialsOf(name) {
  if (!name) return 'OR'
  const parts = name.trim().split(/\s+/)
  const letters = (parts[0]?.[0] || '') + (parts[1]?.[0] || '')
  return letters.toUpperCase() || 'OR'
}

function displayAccountName(user = {}) {
  const name = user.full_name || user.name || ''
  if (name.trim().toLowerCase() === 'seed recruiter') return 'Demo Recruiter'
  return name || user.email || 'Recruiter'
}

function displayRoleLabel(role) {
  if (!role) return 'Recruiter'
  return String(role).replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export default function Sidebar({ isOpen, toggleSidebar, user, onLogout }) {
  const closeOnMobile = () => window.innerWidth <= 1024 && toggleSidebar()

  const displayName = displayAccountName(user)
  const displayRole = displayRoleLabel(user?.role)

  const handleLogout = async () => {
    await onLogout?.()
  }

  return (
    <aside className={'sidebar' + (isOpen ? ' active' : '')}>
      <div className="brand">
        <Link to="/recruiter/" className="brand-logo" aria-label="Go to recruiter dashboard" onClick={closeOnMobile}>
          <img src={nexHireLogo} alt="" className="logo-image" />
        </Link>
        <div className="brand-text">
          <h1>NexHire</h1>
          <span>Recruiter Panel</span>
        </div>
        <button className="close-sidebar" onClick={toggleSidebar} title="Close menu">
          <X size={20} />
        </button>
      </div>

      <div className="nav-label">Workspace</div>
      <nav className="nav">
        {nav.map(({ to, label, icon: Icon, badge, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={closeOnMobile}
            className={({ isActive }) =>
              'nav-item' + (isActive ? ' active' : '')
            }
          >
            <Icon size={18} />
            <span>{label}</span>
            {badge && <span className="badge">{badge}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="avatar">{initialsOf(displayName)}</div>
        <div className="who">
          <strong>{displayName}</strong>
          <span>{displayRole}</span>
        </div>
        <button className="logout-btn" title="Log out" onClick={handleLogout}>
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  )
}
