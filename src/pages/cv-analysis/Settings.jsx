import { useState } from 'react';
import { clearStoredCVState, getDashboardCV, getLatestCVAnalysis } from '../../utils/cv-analysis/latestAnalysis';

const Settings = () => {
  const [latest, setLatest] = useState(() => getLatestCVAnalysis());
  const [dashboardCV, setDashboardCV] = useState(() => getDashboardCV());

  const handleClear = () => {
    clearStoredCVState();
    setLatest(null);
    setDashboardCV(null);
  };

  return (
    <div className="settings-page-container">
      <div className="settings-grid-layout">
        <div className="settings-main-col">
          <div className="settings-card">
            <div className="card-title-icon"><i className="fas fa-database"></i> Saved CV State</div>

            <div className="toggle-row">
              <div className="toggle-text">
                <h4>Latest review</h4>
                <p>{latest?.uploadId ? `Upload #${latest.uploadId}` : 'No latest review saved.'}</p>
              </div>
              <span className="status-indicator online">{latest?.uploadId ? 'Saved' : 'Empty'}</span>
            </div>

            <div className="toggle-row">
              <div className="toggle-text">
                <h4>Dashboard CV</h4>
                <p>{dashboardCV?.uploadId ? `${dashboardCV.fileName || 'Uploaded CV'} · Upload #${dashboardCV.uploadId}` : 'No dashboard CV saved.'}</p>
              </div>
              <span className="status-indicator online">{dashboardCV?.uploadId ? 'Saved' : 'Empty'}</span>
            </div>

            <button className="btn btn-secondary" type="button" onClick={handleClear}>
              <i className="fas fa-trash-can"></i> Clear Saved CV State
            </button>
          </div>
        </div>

        <div className="settings-side-col">
          <div className="settings-card">
            <div className="card-title-icon"><i className="fas fa-circle-info"></i> CV Review</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
              CV upload and review are saved against the selected job.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
