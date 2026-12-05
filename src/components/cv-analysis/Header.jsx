import { useLocation } from 'react-router-dom';

const TITLES = {
  '/': { h1: 'Resume Overview 📄', sub: 'Track your resume health at a glance.' },
  '/upload': { h1: 'Upload Your CV', sub: 'Submit your resume for review.' },
  '/analysis': { h1: 'CV Review', sub: 'Review of your uploaded resume.' },
  '/review': { h1: 'CV Review', sub: 'Review of your uploaded resume.' },
  '/settings': { h1: 'Settings', sub: 'Manage saved CV review state.' },
};

const Header = ({ toggleSidebar }) => {
  const { pathname } = useLocation();
  const t = TITLES[pathname] || TITLES['/'];

  return (
    <header className="main-header">
      <div className="header-left">
        <button className="menu-btn" onClick={toggleSidebar}>
          <i className="fas fa-bars"></i>
        </button>
        <div className="welcome-msg">
          <h1>{t.h1}</h1>
          <p className="desktop-only">{t.sub}</p>
        </div>
      </div>

      <div className="header-right">
        <div className="header-utils">
          <button className="util-btn">
            <i className="fas fa-bell"></i>
            <span className="util-badge"></span>
          </button>
          <button className="util-btn desktop-only">
            <i className="fas fa-question-circle"></i>
          </button>
        </div>

        <div className="user-profile-nav">
          <div className="user-meta desktop-only">
            <span className="user-name">John Doe</span>
            <span className="user-plan">Pro Plan</span>
          </div>
          <div className="user-avatar">JD</div>
        </div>
      </div>
    </header>
  );
};

export default Header;
