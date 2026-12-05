import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import {
  applyThemePreference,
  getStoredThemePreference,
  THEME_CHANGE_EVENT,
} from '../../utils/themePreference'

export default function Layout({ user, onLogout }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [themePreference, setThemePreference] = useState(getStoredThemePreference)

  const toggleSidebar = () => setIsSidebarOpen((open) => !open)

  useEffect(() => {
    applyThemePreference(themePreference)

    const handleThemeChange = (event) => {
      setThemePreference(event.detail?.preference || getStoredThemePreference())
    }
    const handleSystemThemeChange = () => {
      if (themePreference === 'system') applyThemePreference('system')
    }
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)')

    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange)
    if (themePreference === 'system') {
      mediaQuery?.addEventListener?.('change', handleSystemThemeChange)
    }

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange)
      mediaQuery?.removeEventListener?.('change', handleSystemThemeChange)
    }
  }, [themePreference])

  return (
    <div className="app">
      <Sidebar
        isOpen={isSidebarOpen}
        toggleSidebar={toggleSidebar}
        user={user}
        onLogout={onLogout}
      />
      <div className="main">
        <Header toggleSidebar={toggleSidebar} />
        <main className="content">
          <Outlet />
        </main>
      </div>
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={toggleSidebar} />
      )}
    </div>
  )
}
