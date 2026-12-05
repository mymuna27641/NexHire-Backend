import { Link, NavLink } from "react-router-dom";
import nexHireLogo from "../../assets/nexhire-logo.svg";

const navSections = [
  {
    label: "Overview",
    items: [
      { to: "/dashboard/", label: "Dashboard", icon: "fa-th-large", end: true },
      { to: "/profile", label: "Profile", icon: "fa-user" },
    ],
  },
  {
    label: "Jobs",
    items: [
      { to: "/jobs", label: "Job Board", icon: "fa-briefcase" },
      { to: "/applications", label: "Applications", icon: "fa-file-alt" },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/settings", label: "Settings", icon: "fa-cog" },
    ],
  },
];

const Sidebar = ({ isOpen, toggleSidebar, onLogout }) => {
  const handleNavClick = () => {
    if (window.innerWidth < 768) {
      toggleSidebar();
    }
  };

  const handleLogout = async () => {
    if (onLogout) {
      await onLogout();
      return;
    }

    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    window.location.assign("/");
  };

  return (
    <aside className={`sidebar applicant-sidebar ${isOpen ? "active" : ""}`}>
      <div className="sidebar-header">
        <Link
          to="/dashboard/"
          className="logo-box brand-logo-link"
          aria-label="Go to dashboard"
          onClick={handleNavClick}
        >
          <img src={nexHireLogo} alt="" className="logo-image" />
        </Link>

        <span className="brand-title">NexHire</span>

        <button className="close-sidebar" onClick={toggleSidebar}>
          <i className="fas fa-times"></i>
        </button>
      </div>

      <nav>
        <ul className="nav-links">
          {navSections.map((section) => (
            <li className="nav-section" key={section.label}>
              <span className="nav-section-label">{section.label}</span>
              <ul className="nav-section-list">
                {section.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) => (isActive ? "active" : "")}
                      onClick={handleNavClick}
                    >
                      <i className={`fas ${item.icon}`}></i> {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </li>
          ))}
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
