import { useMemo, useState } from 'react';
import JobCard from '../../components/job-portal/JobCard';
import ApplyModal from '../../components/job-portal/ApplyModal';
import { useJobs } from '../../context/job-portal/JobsContext';
import { JOB_TYPES, WORK_MODES, EXPERIENCE_LEVELS } from '../../data/job-portal/jobs';

const BrowseJobs = () => {
  const { jobs, jobsLoading, jobsError, refreshJobs } = useJobs();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('All');
  const [mode, setMode] = useState('All');
  const [level, setLevel] = useState('All');
  const [sort, setSort] = useState('recent');
  const [applyingJob, setApplyingJob] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let result = jobs.filter((job) => {
      const matchesQuery =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.skills.some((s) => s.toLowerCase().includes(q));
      const matchesType = type === 'All' || job.type === type;
      const matchesMode = mode === 'All' || job.mode === mode;
      const matchesLevel = level === 'All' || job.level === level;
      return matchesQuery && matchesType && matchesMode && matchesLevel;
    });

    if (sort === 'featured') {
      result = [...result].sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return result;
  }, [jobs, query, type, mode, level, sort]);

  const clearFilters = () => {
    setQuery('');
    setType('All');
    setMode('All');
    setLevel('All');
  };

  const hasActiveFilters = type !== 'All' || mode !== 'All' || level !== 'All' || query !== '';

  return (
    <div className="jobs-page">
      <div className="page-header-flex">
        <div className="page-title-group">
          <h2>Browse Jobs</h2>
          <p>
            {jobsLoading
              ? 'Loading opportunities...'
              : `${filtered.length} opportunities matching your search.`}
          </p>
        </div>
      </div>

      {jobsError && (
        <div className="empty-state" style={{ marginBottom: '1rem' }}>
          <i className="fas fa-circle-exclamation"></i>
          <h3>Could not load jobs</h3>
          <p>{jobsError}</p>
          <button className="btn btn-primary btn-sm" onClick={refreshJobs}>
            Try again
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="filter-panel">
        <div className="filter-search">
          <div className="search-bar" style={{ width: '100%' }}>
            <i className="fas fa-search"></i>
            <input
              type="text"
              placeholder="Search by title, company, skill or location..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="filter-controls">
          <select className="modern-select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="All">All Types</option>
            {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="modern-select" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="All">Any Location</option>
            {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select className="modern-select" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="All">All Levels</option>
            {EXPERIENCE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select className="modern-select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">Most Recent</option>
            <option value="featured">Featured First</option>
          </select>
          {hasActiveFilters && (
            <button className="btn btn-secondary btn-sm" onClick={clearFilters}>
              <i className="fas fa-xmark"></i> Clear
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {jobsLoading ? (
        <div className="empty-state">
          <i className="fas fa-spinner"></i>
          <h3>Loading jobs</h3>
          <p>Fetching the latest openings from the backend.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <i className="fas fa-magnifying-glass"></i>
          <h3>No jobs found</h3>
          <p>Try adjusting your search or filters.</p>
          <button className="btn btn-primary btn-sm" onClick={clearFilters}>Reset filters</button>
        </div>
      ) : (
        <div className="jobs-grid">
          {filtered.map((job) => (
            <JobCard key={job.id} job={job} onApply={setApplyingJob} />
          ))}
        </div>
      )}

      <ApplyModal key={applyingJob?.id} job={applyingJob} onClose={() => setApplyingJob(null)} />
    </div>
  );
};

export default BrowseJobs;
