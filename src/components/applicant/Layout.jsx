import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import {
  applyThemePreference,
  getStoredThemePreference,
  THEME_CHANGE_EVENT,
} from '../../utils/themePreference';

const Layout = ({ user, onLogout }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [themePreference, setThemePreference] = useState(getStoredThemePreference);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  useEffect(() => {
    applyThemePreference(themePreference);

    const handleThemeChange = (event) => {
      setThemePreference(event.detail?.preference || getStoredThemePreference());
    };
    const handleSystemThemeChange = () => {
      if (themePreference === 'system') applyThemePreference('system');
    };
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');

    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);
    if (themePreference === 'system') {
      mediaQuery?.addEventListener?.('change', handleSystemThemeChange);
    }

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
      mediaQuery?.removeEventListener?.('change', handleSystemThemeChange);
    };
  }, [themePreference]);

  return (
    <>
      <Sidebar
        isOpen={isSidebarOpen}
        toggleSidebar={toggleSidebar}
        onLogout={onLogout}
      />
      <main className="main-content">
        <Header toggleSidebar={toggleSidebar} user={user} />
        <Outlet />
      </main>
      {isSidebarOpen && <div className="sidebar-overlay" onClick={toggleSidebar}></div>}
    </>
  );
};

export default Layout;
