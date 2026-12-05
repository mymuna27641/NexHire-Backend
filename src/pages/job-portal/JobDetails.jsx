import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ApplyModal from '../../components/job-portal/ApplyModal';
import { isDemoSession } from '../../auth/demoAuth';
import { useJobs } from '../../context/job-portal/JobsContext';
import { getJob } from '../../api/jobsApi';
import { getMatchScore, normalizeJobForPortal } from '../../data/job-portal/jobs';

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { jobs, jobsLoading, isSaved, toggleSave, hasApplied } = useJobs();
  const [applyingJob, setApplyingJob] = useState(null);
  const [remoteJob, setRemoteJob] = useState(null);
  const [loadingJob, setLoadingJob] = useState(false);
  const [jobError, setJobError] = useState('');

  const listJob = useMemo(
    () => jobs.find((j) => String(j.id) === String(id)),
    [jobs, id],
  );
  const detailedJob = useMemo(
    () => (remoteJob && String(remoteJob.id) === String(id) ? remoteJob : null),
    [id, remoteJob],
  );
  const job = useMemo(
    () => detailedJob || listJob,
    [detailedJob, listJob],
  );

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;

      setJobError('');

      if (isDemoSession() && listJob) {
        setLoadingJob(false);
        return;
      }

      setLoadingJob(true);

      getJob(id)
        .then((data) => {
          if (active) setRemoteJob(normalizeJobForPortal(data?.data || data?.job || data));
        })
        .catch((error) => {
          if (active) setJobError(error.message || 'Could not load this job.');
        })
        .finally(() => {
          if (active) setLoadingJob(false);
        });
    });

    return () => {
      active = false;
    };
  }, [id, listJob]);

  const isInitialLoading = (jobsLoading || loadingJob) && !job;

  if (isInitialLoading) {
    return (
      <div className="empty-state">
        <i className="fas fa-spinner"></i>
        <h3>Loading job</h3>
        <p>Fetching the latest job details.</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="empty-state">
        <i className="fas fa-circle-question"></i>
        <h3>Job not found</h3>
        <p>{jobError || 'This listing may have been removed.'}</p>
        <Link to="/" className="btn btn-primary btn-sm">Back to Browse</Link>
      </div>
    );
  }

  const saved = isSaved(job.id);
  const applied = hasApplied(job.id);
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const responsibilities = Array.isArray(job.responsibilities) ? job.responsibilities : [];
  const requirements = Array.isArray(job.requirements) ? job.requirements : [];
  const score = getMatchScore({ ...job, skills });

  return (
    <div className="jobs-page">
      <button className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem' }} onClick={() => navigate(-1)}>
        <i className="fas fa-arrow-left"></i> Back
      </button>

      <div className="profile-hero-card">
        <div className="profile-identity">
          <div className="profile-avatar-large" style={{ background: job.logoBg, color: job.logoColor }}>
            {job.logo}
          </div>
          <div className="profile-info-group">
            <div className="profile-name-row">
              <h2>{job.title}</h2>
              {job.featured && <span className="status-indicator online">Featured</span>}
            </div>
            <p className="profile-title">{job.company}</p>
            <div className="profile-meta-tags">
              <span><i className="fas fa-location-dot"></i> {job.location}</span>
              <span><i className="fas fa-laptop-house"></i> {job.mode}</span>
              <span><i className="fas fa-sack-dollar"></i> {job.salary}</span>
              <span><i className="fas fa-clock"></i> {job.postedAgo}</span>
            </div>
          </div>
        </div>
        <div className="profile-actions">
          <button
            className="btn btn-secondary"
            title="Saved jobs are stored on this device because the current backend has no saved-jobs API."
            onClick={() => toggleSave(job.id)}
          >
            <i className={`${saved ? 'fas' : 'far'} fa-bookmark`}></i> {saved ? 'Saved locally' : 'Save locally'}
          </button>
          {applied ? (
            <button className="btn btn-secondary" disabled>
              <i className="fas fa-check"></i> Applied
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setApplyingJob(job)}>
              <i className="fas fa-paper-plane"></i> Apply Now
            </button>
          )}
        </div>
      </div>

      <div className="section-grid">
        <div className="main-column">
          <div className="content-card">
            <h3><i className="fas fa-align-left"></i> About the Role</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{job.description}</p>
          </div>
          <div className="content-card">
            <h3><i className="fas fa-list-check"></i> Responsibilities</h3>
            <ul className="bullet-list">
              {responsibilities.map((r, i) => (
                <li key={i}><i className="fas fa-circle-check"></i> {r}</li>
              ))}
            </ul>
          </div>
          {requirements.length > 0 && (
            <div className="content-card">
              <h3><i className="fas fa-clipboard-check"></i> Requirements</h3>
              <ul className="bullet-list">
                {requirements.map((requirement, i) => (
                  <li key={i}><i className="fas fa-circle-check"></i> {requirement}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="side-column">
          <div className="content-card">
            <h3><i className="fas fa-wand-magic-sparkles"></i> AI Match</h3>
            <div className="match-ring-wrap">
              <div className="match-ring" style={{ '--score': score }}>
                <span>{score}%</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center', marginTop: '0.75rem' }}>
                Based on your skills profile
              </p>
            </div>
          </div>
          <div className="content-card">
            <h3><i className="fas fa-code"></i> Required Skills</h3>
            <div className="skill-tags">
              {skills.map((s) => (
                <span key={s} className="skill-tag-sm">{s}</span>
              ))}
            </div>
          </div>
          <div className="content-card">
            <h3><i className="fas fa-circle-info"></i> Overview</h3>
            <div className="overview-row"><span>Job Type</span><strong>{job.type}</strong></div>
            <div className="overview-row"><span>Experience</span><strong>{job.level}</strong></div>
            <div className="overview-row"><span>Work Mode</span><strong>{job.mode}</strong></div>
            <div className="overview-row"><span>Salary</span><strong>{job.salary}</strong></div>
          </div>
        </div>
      </div>

      <ApplyModal key={applyingJob?.id} job={applyingJob} onClose={() => setApplyingJob(null)} />
    </div>
  );
};

export default JobDetails;
