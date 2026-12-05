import { Navigate, useLocation } from 'react-router-dom';

const getReviewRoute = () =>
  window.location.pathname.startsWith('/cv-') ? '/cv-review' : '/review';

const Analysis = () => {
  const location = useLocation();

  return <Navigate to={`${getReviewRoute()}${location.search}`} replace />;
};

export default Analysis;
