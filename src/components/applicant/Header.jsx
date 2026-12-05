const getDisplayName = (user) => {
  const name = user?.full_name || user?.name || user?.username;
  if (name) return name;

  if (user?.email) return user.email.split('@')[0];

  return 'Candidate';
};

const getInitials = (name) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');

  return initials.toUpperCase() || 'C';
};

const Header = ({ toggleSidebar, user }) => {
  const displayName = getDisplayName(user);
  const initials = getInitials(displayName);

  return (
    <header className="main-header applicant-shell-header">
      <div className="header-left">
        <button className="menu-btn" onClick={toggleSidebar}>
          <i className="fas fa-bars"></i>
        </button>
        <div className="welcome-msg">
          <span className="workspace-kicker">
            <i className="fas fa-sparkles"></i>
            Candidate workspace
          </span>
          <h1>Hello, {displayName}</h1>
          <p className="desktop-only">Your applications, tests, and CV insights are ready.</p>
        </div>
      </div>
      
      <div className="header-right">
        <div className="user-profile-nav">
          <div className="user-avatar">{initials}</div>
          <div className="user-meta desktop-only">
            <span className="user-name">{displayName}</span>
            <span className="user-plan">Candidate</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
