import { useMemo, useState } from 'react';
import JobCard from '../../components/job-portal/JobCard';
import ApplyModal from '../../components/job-portal/ApplyModal';
import { useJobs } from '../../context/job-portal/JobsContext';
import { userSkills, getMatchScore } from '../../data/job-portal/jobs';

const Recommendations = () => {
  const { jobs } = useJobs();
  const [applyingJob, setApplyingJob] = useState(null);

  // Rank all jobs by AI match score, keep the strongest matches first.
  const ranked = useMemo(
    () =>
      jobs
        .map((job) => ({ job, score: getMatchScore(job) }))
        .sort((a, b) => b.score - a.score),
    [jobs]
  );

  const topPick = ranked[0];

  return (
    <div className="jobs-page">
      <div className="page-header-flex">
        <div className="page-title-group">
          <h2>
            AI Recommendations <i className="fas fa-wand-magic-sparkles" style={{ color: 'var(--primary)' }}></i>
          </h2>
          <p>Matched to your skills with our recommendation engine.</p>
        </div>
      </div>

      {/* Skills the engine is matching against */}
      <div className="ai-banner">
        <div className="ai-banner-icon">
          <i className="fas fa-brain"></i>
        </div>
        <div className="ai-banner-content">
          <h4>Matching against your profile</h4>
          <div className="skill-tags" style={{ marginTop: '0.5rem' }}>
            {userSkills.map((s) => (
              <span key={s} className="skill-tag-sm">{s}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Highlighted top pick */}
      {topPick && (
        <div className="top-pick-card">
          <div className="top-pick-badge">
            <i className="fas fa-star"></i> Top Pick · {topPick.score}% match
          </div>
          <div className="top-pick-body">
            <div className="job-logo" style={{ background: topPick.job.logoBg, color: topPick.job.logoColor }}>
              {topPick.job.logo}
            </div>
            <div style={{ flex: 1 }}>
              <h3 className="job-title">{topPick.job.title}</h3>
              <p className="job-company"><i className="fas fa-building"></i> {topPick.job.company} · {topPick.job.location}</p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                {topPick.job.description}
              </p>
            </div>
            <button className="btn btn-primary" onClick={() => setApplyingJob(topPick.job)}>
              <i className="fas fa-paper-plane"></i> Apply Now
            </button>
          </div>
        </div>
      )}

      <div className="jobs-grid">
        {ranked.slice(1).map(({ job, score }) => (
          <JobCard key={job.id} job={job} matchScore={score} onApply={setApplyingJob} />
        ))}
      </div>

      <ApplyModal key={applyingJob?.id} job={applyingJob} onClose={() => setApplyingJob(null)} />
    </div>
  );
};

export default Recommendations;
