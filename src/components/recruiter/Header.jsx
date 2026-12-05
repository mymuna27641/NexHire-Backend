import { Search, Bell, Settings, Menu } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function Header({ toggleSidebar }) {
  const navigate = useNavigate()

  return (
    <header className="header">
      <button className="menu-btn" onClick={toggleSidebar} title="Menu">
        <Menu size={18} />
      </button>

      {/* <div className="page-title">
        <h2>{t.h}</h2>
        <p>{t.p}</p>
      </div> */}

      <div className="search">
        <Search size={16} />
        <input
          placeholder="Global search unavailable"
          disabled
          title="Global search is not available in the current backend."
        />
      </div>

      <button className="icon-btn" title="Notifications">
        <Bell size={18} />
        <span className="dot" />
      </button>
      <button className="icon-btn" title="Settings" onClick={() => navigate('/recruiter/profile')}>
        <Settings size={18} />
      </button>
    </header>
  )
}
