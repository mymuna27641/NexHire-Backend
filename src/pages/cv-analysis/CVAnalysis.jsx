import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from '../../components/cv-analysis/Layout';
import Dashboard from './Dashboard';
import Upload from './Upload';
import History from './History';
import Settings from './Settings';
import '../../styles/cv-analysis.css';

function ReviewRedirect() {
  const location = useLocation();

  return <Navigate to={`/review${location.search}`} replace />;
}

function CVAnalysis({ onLogout }) {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout onLogout={onLogout} />}>
          <Route index element={<Dashboard />} />
          <Route path="upload" element={<Upload />} />
          <Route path="analysis" element={<ReviewRedirect />} />
          <Route path="review" element={<History />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default CVAnalysis;
