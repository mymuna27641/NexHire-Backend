const Header = ({ toggleSidebar }) => {
  return (
    <header className="main-header">
      <div className="header-left">
        <button className="menu-btn" onClick={toggleSidebar}>
          <i className="fas fa-bars"></i>
        </button>
        <div className="welcome-msg">
          <h1>Find your next role 👋</h1>
          <p className="desktop-only">Browse roles tailored to your skills.</p>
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
            <span className="user-plan">Job Seeker</span>
          </div>
          <div className="user-avatar">JD</div>
        </div>
      </div>
    </header>
  );
};

export default Header;
