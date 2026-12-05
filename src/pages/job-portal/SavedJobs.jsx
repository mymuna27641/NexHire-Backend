import { useState } from 'react';
import { Link } from 'react-router-dom';
import JobCard from '../../components/job-portal/JobCard';
import ApplyModal from '../../components/job-portal/ApplyModal';
import { useJobs } from '../../context/job-portal/JobsContext';

const SavedJobs = () => {
  const {
    savedJobs,
    savedJobsLoading,
    savedJobsError,
    refreshSavedJobs,
  } = useJobs();
  const [applyingJob, setApplyingJob] = useState(null);

  return (
    <div className="jobs-page">
      <div className="page-header-flex">
        <div className="page-title-group">
          <h2>Saved Jobs</h2>
          <p>{savedJobs.length} local bookmark{savedJobs.length !== 1 ? 's' : ''} on this device.</p>
        </div>
      </div>

      {savedJobsError && (
        <div className="empty-state" style={{ marginBottom: '1rem' }}>
          <i className="fas fa-circle-exclamation"></i>
          <h3>Could not load saved jobs</h3>
          <p>{savedJobsError}</p>
          <button className="btn btn-primary btn-sm" onClick={refreshSavedJobs}>
            Try again
          </button>
        </div>
      )}

      {savedJobsLoading ? (
        <div className="empty-state">
          <i className="fas fa-spinner"></i>
          <h3>Loading saved jobs</h3>
          <p>Loading bookmarks saved on this device.</p>
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="empty-state">
          <i className="far fa-bookmark"></i>
          <h3>No saved jobs yet</h3>
          <p>Tap the bookmark icon on any job to save it here.</p>
          <Link to="/" className="btn btn-primary btn-sm">
            <i className="fas fa-briefcase"></i> Browse Jobs
          </Link>
        </div>
      ) : (
        <div className="jobs-grid">
          {savedJobs.map((job) => (
            <JobCard key={job.id} job={job} onApply={setApplyingJob} />
          ))}
        </div>
      )}

      <ApplyModal key={applyingJob?.id} job={applyingJob} onClose={() => setApplyingJob(null)} />
    </div>
  );
};

export default SavedJobs;
