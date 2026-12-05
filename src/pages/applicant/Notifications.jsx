import { useState } from 'react';

const Notifications = () => {
  const [notifs, setNotifs] = useState([
    {
      id: 1,
      title: 'Technical Interview Scheduled',
      message: 'Google Inc. has confirmed your technical round for the Senior Systems Architect position. The session will be conducted via Google Meet.',
      time: '2 hours ago',
      icon: 'fas fa-calendar-alt',
      unread: true,
      action: 'Acknowledge'
    },
    {
      id: 2,
      title: 'Percentile Milestone Reached',
      message: 'Your recent assessment results in "System Architecture" have placed you in the top 1% of global professionals on the platform.',
      time: '5 hours ago',
      icon: 'fas fa-award',
      unread: true,
      action: 'View Certificate'
    },
    {
      id: 3,
      title: 'Talent Inquiry',
      message: 'A senior recruiter from Netflix has requested access to your full technical portfolio and verified assessment history.',
      time: '1 day ago',
      icon: 'fas fa-briefcase',
      unread: false,
      action: 'Manage Access'
    }
  ]);

  const markAsRead = (id) => {
    setNotifs(notifs.map(n => n.id === id ? { ...n, unread: false } : n));
  };

  return (
    <div className="notif-page-container">
      {/* Notifications Header Area */}
      <div className="page-header-flex">
        <div className="page-title-group">
          <h2>Notifications</h2>
          <p>Stay updated with your latest activities and alerts.</p>
        </div>
        <div className="leaderboard-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => setNotifs(notifs.map(n => ({ ...n, unread: false })))}>
            <i className="fas fa-check-double"></i> Mark all as read
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="notif-filters">
        <button className="notif-tab active">All Notifications</button>
        <button className="notif-tab">Unread</button>
        <button className="notif-tab">Archived</button>
      </div>

      <div className="notif-list">
        {notifs.map((notif) => (
          <div 
            key={notif.id} 
            className={`notif-card-minimal ${notif.unread ? 'unread' : ''}`}
            onClick={() => markAsRead(notif.id)}
          >
            <div className="notif-icon-wrapper">
              <i className={notif.icon}></i>
            </div>
            <div className="notif-content-area">
              <div className="notif-header-row">
                <h4>{notif.title}</h4>
                <span className="notif-time-sm">{notif.time}</span>
              </div>
              <p className="notif-msg-text">{notif.message}</p>
              <div className="notif-footer-actions">
                <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); markAsRead(notif.id); }}>
                  {notif.action}
                </button>
                <button className="btn-icon-only" title="Archive">
                  <i className="fas fa-archive"></i>
                </button>
              </div>
            </div>
            {notif.unread && <div className="unread-dot-indicator"></div>}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Notifications;
