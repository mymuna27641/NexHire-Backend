import { Link, NavLink } from 'react-router-dom';
import nexHireLogo from '../../assets/nexhire-logo.svg';
import { useJobs } from '../../context/job-portal/JobsContext';

const Sidebar = ({ isOpen, toggleSidebar, onLogout }) => {
  const { savedIds, applications } = useJobs();

  const closeOnMobile = () => window.innerWidth < 768 && toggleSidebar();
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
        <Link to="/" className="logo-box brand-logo-link" aria-label="Go to job board" onClick={closeOnMobile}>
          <img src={nexHireLogo} alt="" className="logo-image" />
        </Link>
        <span className="brand-title">NexHire</span>
        <button className="close-sidebar" onClick={toggleSidebar}>
          <i className="fas fa-times"></i>
        </button>
      </div>
      <nav>
        <ul className="nav-links">
          <li>
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeOnMobile}>
              <i className="fas fa-briefcase"></i> Browse Jobs
            </NavLink>
          </li>
          <li>
            <NavLink to="/recommendations" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeOnMobile}>
              <i className="fas fa-wand-magic-sparkles"></i> AI Recommendations
            </NavLink>
          </li>
          <li>
            <NavLink to="/saved" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeOnMobile}>
              <i className="fas fa-bookmark"></i> Saved Jobs
              {savedIds.length > 0 && <span className="nav-count">{savedIds.length}</span>}
            </NavLink>
          </li>
          <li>
            <NavLink to="/applications" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeOnMobile}>
              <i className="fas fa-paper-plane"></i> My Applications
              {applications.length > 0 && <span className="nav-count">{applications.length}</span>}
            </NavLink>
          </li>
        </ul>
      </nav>
      <div className="sidebar-footer">
        <button className="btn btn-danger btn-block" type="button" onClick={handleLogout}>
          <i className="fas fa-sign-out-alt"></i>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
