const Leaderboard = () => {
  const users = [
    {
      rank: '01',
      name: 'Alice Smith',
      role: 'Cloud Architect',
      initials: 'AS',
      avatarBg: '#fff7ed',
      avatarColor: '#ea580c',
      competencies: ['AWS', 'Kubernetes'],
      score: 985,
      status: 'Hired • TechNova',
      statusClass: 'status-hired'
    },
    {
      rank: '02',
      name: 'Bob Wilson',
      role: 'Data Scientist',
      initials: 'BW',
      avatarBg: 'var(--primary-soft)',
      avatarColor: 'var(--primary)',
      competencies: ['Python', 'PyTorch'],
      score: 960,
      status: 'In Assessment',
      statusClass: 'status-process'
    },
    {
      rank: '12',
      name: 'John Doe',
      role: 'Systems Architect',
      initials: 'JD',
      avatarBg: 'var(--primary)',
      avatarColor: 'white',
      competencies: ['React', 'Node.js'],
      score: 850,
      status: 'In Assessment',
      statusClass: 'status-process',
      isMe: true
    }
  ];

  return (
    <div className="leaderboard-container">
      {/* Leaderboard Header Area */}
      <div className="page-header-flex">
        <div className="page-title-group">
          <h2>Global Leaderboard</h2>
          <p>Compete with the top 1% of global talent.</p>
        </div>
        <div className="leaderboard-actions">
          <div className="search-bar">
            <i className="fas fa-search"></i>
            <input type="text" placeholder="Search players..." />
          </div>
          <button className="btn btn-secondary">
            <i className="fas fa-filter"></i> Filters
          </button>
        </div>
      </div>

      {/* Leaderboard Header Stats */}
      <div className="stats-grid compact" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--primary)' }}>
            <i className="fas fa-trophy"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Your Rank</div>
            <div className="stat-value">12th</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--success)' }}>
            <i className="fas fa-users"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Players</div>
            <div className="stat-value">12.4k</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--warning)' }}>
            <i className="fas fa-star"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Avg. Score</div>
            <div className="stat-value">850</div>
          </div>
        </div>
      </div>

      <div className="leaderboard-card">
        <div className="leaderboard-table-container">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Professional</th>
                <th>Core Competencies</th>
                <th>Talent Score</th>
                <th>Acquisition Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, index) => (
                <tr key={index} className={user.isMe ? 'my-rank' : ''}>
                  <td className="rank-cell" style={user.isMe ? { color: 'var(--primary)' } : {}}>{user.rank}</td>
                  <td>
                    <div className="user-cell">
                      <div className="user-avatar-md" style={{ background: user.avatarBg, color: user.avatarColor }}>
                        {user.initials}
                      </div>
                      <div>
                        <p className="user-name">
                          {user.name} 
                          {user.isMe && (
                            <span style={{ fontSize: '0.65rem', background: 'var(--primary)', color: 'white', padding: '2px 5px', borderRadius: '3px', marginLeft: '5px' }}>
                              YOU
                            </span>
                          )}
                        </p>
                        <p className="user-role">{user.role}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    {user.competencies.map((skill, idx) => (
                      <span key={idx} className="skill-tag-sm">{skill}</span>
                    ))}
                  </td>
                  <td>
                    <span className="score-cell">{user.score}</span>
                  </td>
                  <td>
                    <span className={`status-badge ${user.statusClass}`}>{user.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
