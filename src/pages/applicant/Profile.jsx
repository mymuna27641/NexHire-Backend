import { useEffect, useMemo, useState } from 'react';
import { updateCurrentUser } from '../../auth/authApi';
import {
  createApplicantProfile,
  getApplicantProfile,
  updateApplicantProfile,
} from '../../api/profileApi';

const emptyProfile = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  dateOfBirth: '',
  headline: '',
  bio: '',
  skills: '',
  experienceLevel: '',
  desiredRole: '',
  expectedSalary: '',
  linkedinUrl: '',
  githubUrl: '',
  portfolioUrl: '',
  isOpenToWork: true,
};

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null;
  } catch {
    return null;
  }
};

const initials = (name) =>
  String(name || 'Candidate')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

const toForm = (profile, user) => ({
  fullName: profile?.user?.full_name || user?.full_name || '',
  email: profile?.user?.email || user?.email || '',
  phone: profile?.phone || '',
  location: profile?.location || '',
  dateOfBirth: profile?.date_of_birth || '',
  headline: profile?.headline || '',
  bio: profile?.bio || '',
  skills: Array.isArray(profile?.skills) ? profile.skills.join(', ') : '',
  experienceLevel: profile?.experience_level || '',
  desiredRole: profile?.desired_role || '',
  expectedSalary: profile?.expected_salary || '',
  linkedinUrl: profile?.linkedin_url || '',
  githubUrl: profile?.github_url || '',
  portfolioUrl: profile?.portfolio_url || '',
  isOpenToWork: profile?.is_open_to_work ?? true,
});

const toPayload = (form) => ({
  phone: form.phone,
  location: form.location,
  date_of_birth: form.dateOfBirth || null,
  headline: form.headline,
  bio: form.bio,
  skills: form.skills
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean),
  experience_level: form.experienceLevel,
  desired_role: form.desiredRole,
  expected_salary: form.expectedSalary ? Number(form.expectedSalary) : null,
  linkedin_url: form.linkedinUrl,
  github_url: form.githubUrl,
  portfolio_url: form.portfolioUrl,
  is_open_to_work: form.isOpenToWork,
});

const Profile = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const user = useMemo(() => getStoredUser(), []);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(async () => {
      setLoading(true);
      setError('');

      try {
        const data = await getApplicantProfile();
        if (!active) return;
        setProfile(data);
        setForm(toForm(data, user));
      } catch (err) {
        if (!active) return;
        if (err.status === 404) {
          setProfile(null);
          setForm(toForm(null, user));
        } else {
          setError(err.message || 'Could not load profile.');
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [user]);

  const skills = form.skills
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean);

  const displayName = form.fullName || user?.full_name || 'Candidate';
  const displayEmail = form.email || user?.email || '';
  const headline = form.headline || form.desiredRole || 'Applicant profile';
  const summary =
    form.bio ||
    'Create your applicant profile so recruiters can understand your skills, experience, and target role.';

  const handleChange = (event) => {
    const { name, type, checked, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      if (form.fullName && form.fullName !== user?.full_name) {
        const updatedUser = await updateCurrentUser({ full_name: form.fullName });
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }

      const payload = toPayload(form);
      const response = profile
        ? await updateApplicantProfile(payload)
        : await createApplicantProfile(payload);
      const nextProfile = response?.data || response;

      setProfile(nextProfile);
      setForm(toForm(nextProfile, getStoredUser()));
      setNotice('Profile saved.');
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-container">
      {(error || notice) && (
        <div className="empty-state" style={{ marginBottom: '1rem' }}>
          <i className={`fas ${error ? 'fa-circle-exclamation' : 'fa-circle-check'}`}></i>
          <h3>{error ? 'Profile notice' : 'Saved'}</h3>
          <p>{error || notice}</p>
        </div>
      )}

      <div className="profile-hero-card">
        <div className="profile-identity">
          <div className="profile-avatar-large">{initials(displayName)}</div>
          <div className="profile-info-group">
            <div className="profile-name-row">
              <h2>{loading ? 'Loading profile...' : displayName}</h2>
              <span className="status-indicator online">
                {form.isOpenToWork ? 'Available for Work' : 'Not Open to Work'}
              </span>
            </div>
            <p className="profile-title">{headline}</p>
            <div className="profile-meta-tags">
              {form.location && <span><i className="fas fa-map-marker-alt"></i> {form.location}</span>}
              {displayEmail && <span><i className="fas fa-envelope"></i> {displayEmail}</span>}
              {form.phone && <span><i className="fas fa-phone"></i> {form.phone}</span>}
            </div>
          </div>
        </div>

        <div className="profile-actions">
          <button
            onClick={() => setIsModalOpen(true)}
            className="btn btn-primary"
            disabled={loading}
          >
            <i className="fas fa-pen"></i> {profile ? 'Edit Profile' : 'Create Profile'}
          </button>
        </div>
      </div>

      <div className="badges-row">
        {skills.length ? (
          skills.slice(0, 8).map((skill) => (
            <span className="profile-badge" key={skill}>{skill}</span>
          ))
        ) : (
          <span className="profile-badge">No skills added yet</span>
        )}
      </div>

      <div className="section-grid">
        <div className="main-column">
          <div className="content-card">
            <h3><i className="fas fa-info-circle"></i> Executive Summary</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.7' }}>
              {summary}
            </p>
          </div>

          <div className="content-card">
            <h3><i className="fas fa-briefcase"></i> Career Target</h3>
            <div className="overview-row"><span>Desired Role</span><strong>{form.desiredRole || '-'}</strong></div>
            <div className="overview-row"><span>Experience</span><strong>{form.experienceLevel || '-'}</strong></div>
            <div className="overview-row"><span>Expected Salary</span><strong>{form.expectedSalary || '-'}</strong></div>
          </div>
        </div>

        <div className="side-column">
          <div className="content-card">
            <h3><i className="fas fa-link"></i> Links</h3>
            <div className="overview-row"><span>LinkedIn</span><strong>{form.linkedinUrl || '-'}</strong></div>
            <div className="overview-row"><span>GitHub</span><strong>{form.githubUrl || '-'}</strong></div>
            <div className="overview-row"><span>Portfolio</span><strong>{form.portfolioUrl || '-'}</strong></div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay active profile-modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-container profile-modal-container">
            <form className="profile-modal-form" onSubmit={handleSave}>
              <div className="modal-header">
                <h2>{profile ? 'Edit Professional Profile' : 'Create Professional Profile'}</h2>
                <button type="button" className="close-modal" onClick={() => setIsModalOpen(false)}>&times;</button>
              </div>
              <div className="modal-body profile-modal-body">
                <div className="modal-form-group">
                  <label htmlFor="fullName">Full Name</label>
                  <input id="fullName" name="fullName" value={form.fullName} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="headline">Professional Title</label>
                  <input id="headline" name="headline" value={form.headline} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="location">Location</label>
                  <input id="location" name="location" value={form.location} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="phone">Phone</label>
                  <input id="phone" name="phone" value={form.phone} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="bio">Executive Summary</label>
                  <textarea id="bio" name="bio" rows="4" value={form.bio} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="skills">Skills</label>
                  <input id="skills" name="skills" value={form.skills} onChange={handleChange} placeholder="Python, Django, React" />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="experienceLevel">Experience Level</label>
                  <select id="experienceLevel" name="experienceLevel" value={form.experienceLevel} onChange={handleChange}>
                    <option value="">Select level</option>
                    <option value="0-1">0-1 Years</option>
                    <option value="1-3">1-3 Years</option>
                    <option value="3-5">3-5 Years</option>
                    <option value="5-10">5-10 Years</option>
                    <option value="10+">10+ Years</option>
                  </select>
                </div>
                <div className="modal-form-group">
                  <label htmlFor="desiredRole">Desired Role</label>
                  <input id="desiredRole" name="desiredRole" value={form.desiredRole} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="expectedSalary">Expected Salary</label>
                  <input id="expectedSalary" name="expectedSalary" type="number" min="0" value={form.expectedSalary} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="linkedinUrl">LinkedIn URL</label>
                  <input id="linkedinUrl" name="linkedinUrl" value={form.linkedinUrl} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="githubUrl">GitHub URL</label>
                  <input id="githubUrl" name="githubUrl" value={form.githubUrl} onChange={handleChange} />
                </div>
                <div className="modal-form-group">
                  <label htmlFor="portfolioUrl">Portfolio URL</label>
                  <input id="portfolioUrl" name="portfolioUrl" value={form.portfolioUrl} onChange={handleChange} />
                </div>
                <div className="modal-form-group profile-checkbox-field">
                  <label className="profile-modal-checkbox">
                    <input
                      type="checkbox"
                      name="isOpenToWork"
                      checked={form.isOpenToWork}
                      onChange={handleChange}
                    />{' '}
                    Open to work
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
