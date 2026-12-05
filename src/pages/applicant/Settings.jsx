import { useState } from 'react';
import {
  DEFAULT_THEME_PREFERENCE,
  getStoredThemePreference,
  saveThemePreference,
} from '../../utils/themePreference';

const themeChoices = [
  {
    id: 'light',
    label: 'Light Mode',
    icon: 'fa-sun',
    color: '#f59e0b',
  },
  {
    id: 'dark',
    label: 'Dark Mode',
    icon: 'fa-moon',
    color: 'var(--primary)',
  },
  {
    id: 'system',
    label: 'System',
    icon: 'fa-desktop',
    color: '#64748b',
  },
];

const Settings = () => {
  const [themePreference, setThemePreference] = useState(getStoredThemePreference);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [visiblePasswords, setVisiblePasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const handleThemeSelect = (nextTheme) => {
    setThemePreference(saveThemePreference(nextTheme));
  };

  const resetTheme = () => {
    setThemePreference(saveThemePreference(DEFAULT_THEME_PREFERENCE));
  };

  const togglePasswordVisibility = (field) => {
    setVisiblePasswords((current) => ({
      ...current,
      [field]: !current[field],
    }));
  };

  const handlePasswordChange = (field, value) => {
    setPasswordForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  return (
    <div className="settings-page-container">
      {/* Settings Header Area */}
      <div className="page-header-flex">
        <div className="page-title-group">
          <h2>Account Settings</h2>
          <p>Manage your professional profile and account preferences.</p>
        </div>
        <div className="leaderboard-actions">
          <button
            className="btn btn-primary btn-sm"
            disabled
            title="Account settings save is not available in the current backend."
          >
            <i className="fas fa-save"></i> Save All Changes
          </button>
        </div>
      </div>

      <div className="settings-grid-layout">
        {/* Left Column: Primary Settings */}
        <div className="settings-main-col">
          <div className="settings-card">
            <div className="card-title-icon"><i className="fas fa-key"></i> Security & Access</div>
            <div className="scrollable-content">
              <div className="sub-heading">Update Password</div>
              
              <div className="settings-form-row">
                <div className="form-field">
                  <label className="input-label">Current Password</label>
                  <div className="password-input-wrapper">
                    <input
                      type={visiblePasswords.current ? 'text' : 'password'}
                      placeholder="Enter current password"
                      value={passwordForm.currentPassword}
                      onChange={(event) => handlePasswordChange('currentPassword', event.target.value)}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="password-visibility-toggle"
                      onClick={() => togglePasswordVisibility('current')}
                      aria-label={visiblePasswords.current ? 'Hide current password' : 'Show current password'}
                    >
                      <i className={`fas ${visiblePasswords.current ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                    </button>
                  </div>
                </div>
              </div>

              <div className="settings-form-row">
                <div className="form-field">
                  <label className="input-label">New Password</label>
                  <div className="password-input-wrapper">
                    <input
                      type={visiblePasswords.next ? 'text' : 'password'}
                      placeholder="Min. 8 characters"
                      value={passwordForm.newPassword}
                      onChange={(event) => handlePasswordChange('newPassword', event.target.value)}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="password-visibility-toggle"
                      onClick={() => togglePasswordVisibility('next')}
                      aria-label={visiblePasswords.next ? 'Hide new password' : 'Show new password'}
                    >
                      <i className={`fas ${visiblePasswords.next ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                    </button>
                  </div>
                </div>
                <div className="form-field">
                  <label className="input-label">Confirm Password</label>
                  <div className="password-input-wrapper">
                    <input
                      type={visiblePasswords.confirm ? 'text' : 'password'}
                      placeholder="Re-type new password"
                      value={passwordForm.confirmPassword}
                      onChange={(event) => handlePasswordChange('confirmPassword', event.target.value)}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="password-visibility-toggle"
                      onClick={() => togglePasswordVisibility('confirm')}
                      aria-label={visiblePasswords.confirm ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      <i className={`fas ${visiblePasswords.confirm ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                    </button>
                  </div>
                </div>
              </div>

              <button
                className="btn btn-secondary"
                type="button"
                disabled
                title="Password update is not available in the current backend."
              >
                Update Security
              </button>
            </div>
          </div>

          <div className="settings-card">
            <div className="card-title-icon"><i className="fas fa-bell"></i> Notification Preferences</div>
            <div className="scrollable-content">
              <div className="toggle-row">
                <div className="toggle-text">
                  <h4>Email Notifications</h4>
                  <p>Updates about security and profile activity</p>
                </div>
                <label className="switch">
                  <input type="checkbox" defaultChecked disabled />
                  <span className="slider"></span>
                </label>
              </div>

              <div className="toggle-row">
                <div className="toggle-text">
                  <h4>Quiz & Assessment Alerts</h4>
                  <p>Get notified about new tests and results</p>
                </div>
                <label className="switch">
                  <input type="checkbox" defaultChecked disabled />
                  <span className="slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Secondary Settings */}
        <div className="settings-side-col">
          <div className="settings-card">
            <div className="card-title-icon"><i className="fas fa-cog"></i> Preferences</div>
            <div className="scrollable-content">
              <div className="theme-heading-row">
                <div className="sub-heading">Interface Theme</div>
                <button
                  type="button"
                  className={`theme-reset-button ${themePreference === DEFAULT_THEME_PREFERENCE ? 'active' : ''}`}
                  onClick={resetTheme}
                >
                  <i className="fas fa-rotate-left"></i>
                  Reset
                </button>
              </div>

              {themeChoices.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  className={`selector-item theme-option ${themePreference === theme.id ? 'active' : ''}`}
                  onClick={() => handleThemeSelect(theme.id)}
                >
                  <div>
                    <i className={`fas ${theme.icon}`} style={{ color: theme.color }}></i>{' '}
                    {theme.label}
                  </div>
                  {themePreference === theme.id && <i className="fas fa-check-circle"></i>}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-card">
            <div className="card-title-icon"><i className="fas fa-lock"></i> Privacy</div>
            <div className="scrollable-content">
              <div className="sub-heading">Profile Visibility</div>
              <div
                className="dropdown-mock"
                title="Profile visibility preferences are not available in the current backend."
              >
                <div><i className="fas fa-globe-americas" style={{ color: '#3b82f6', marginRight: '0.75rem' }}></i> Public Profile</div>
                <i className="fas fa-chevron-down"></i>
              </div>

              <div className="toggle-row border-none">
                <div className="toggle-text">
                  <h4>Anonymous Usage</h4>
                  <p>Help us improve by sharing data</p>
                </div>
                <label className="switch">
                  <input type="checkbox" defaultChecked disabled />
                  <span className="slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
