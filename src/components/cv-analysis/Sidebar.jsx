import { Link, NavLink } from 'react-router-dom';
import nexHireLogo from '../../assets/nexhire-logo.svg';

const Sidebar = ({ isOpen, toggleSidebar, onLogout }) => {
  const handleNav = () => window.innerWidth < 768 && toggleSidebar();
  const handleLogout = async () => {
    if (onLogout) {
      await onLogout();
      return;
    }

    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    window.location.assign('/');
  };

  return (
    <aside className={`sidebar ${isOpen ? 'active' : ''}`}>
      <div className="sidebar-header">
        <Link to="/" className="logo-box brand-logo-link" aria-label="Go to CV review overview" onClick={handleNav}>
          <img src={nexHireLogo} alt="" className="logo-image" />
        </Link>
        <span className="brand-title">NexHire</span>
        <button className="close-sidebar" onClick={toggleSidebar}>
          <i className="fas fa-times"></i>
        </button>
      </div>
      <nav>
        <p className="nav-section-label">CV Review</p>
        <ul className="nav-links">
          <li>
            <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''} onClick={handleNav}>
              <i className="fas fa-gauge-high"></i> Overview
            </NavLink>
          </li>
          <li>
            <NavLink to="/upload" className={({ isActive }) => isActive ? 'active' : ''} onClick={handleNav}>
              <i className="fas fa-cloud-arrow-up"></i> Upload CV
            </NavLink>
          </li>
          <li>
            <NavLink to="/review" className={({ isActive }) => isActive ? 'active' : ''} onClick={handleNav}>
              <i className="fas fa-clipboard-check"></i> CV Review
            </NavLink>
          </li>
        </ul>
        <p className="nav-section-label">Account</p>
        <ul className="nav-links">
          <li>
            <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''} onClick={handleNav}>
              <i className="fas fa-cog"></i> Settings
            </NavLink>
          </li>
        </ul>
      </nav>
      <div className="sidebar-footer">
        <div className="upgrade-card">
          <i className="fas fa-bolt"></i>
          <h4>CV Review</h4>
          <p>Keep your resume feedback simple and current.</p>
          <button className="btn btn-block upgrade-btn">Upgrade</button>
        </div>
        <button className="btn btn-danger btn-block" type="button" onClick={handleLogout}>
          <i className="fas fa-sign-out-alt"></i>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
