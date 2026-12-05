import { apiRequest, qs } from "./client";

export const startIQTest = (jobId) =>
  apiRequest(`/ai/iq-test/start/${jobId}/`, { method: "POST" });

export const submitIQTest = (testId, answers) =>
  apiRequest(`/ai/iq-test/submit/${testId}/`, {
    method: "POST",
    body: { answers },
  });

export const getIQTestResult = (testId) =>
  apiRequest(`/ai/iq-test/result/${testId}/`);

export const getIQLeaderboard = (jobId) =>
  apiRequest(`/ai/iq-test/leaderboard/${jobId}/`);

export const getIQHistory = () => apiRequest("/ai/iq-test/history/");

export const uploadCV = (jobId, file) => {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest(`/ai/cv/upload/${jobId}/`, {
    method: "POST",
    body: formData,
  });
};

export const analyzeCV = (uploadId) =>
  apiRequest(`/ai/cv/analyze/${uploadId}/`, { method: "POST" });

export const getCVAnalysisResult = (uploadId) =>
  apiRequest(`/ai/cv/result/${uploadId}/`);

export const getCVLeaderboard = (jobId) =>
  apiRequest(`/ai/cv/leaderboard/${jobId}/`);

export const getCVReview = (uploadId) =>
  apiRequest(`/ai/cv/review/${uploadId}/`);

export const getCombinedLeaderboard = (jobId) =>
  apiRequest(`/ai/ranking/leaderboard/${jobId}/`);

export const getTopApplicants = (jobId, params) =>
  apiRequest(`/ai/ranking/top/${jobId}/${qs(params)}`);

export const getRankingDashboard = (jobId) =>
  apiRequest(`/ai/ranking/dashboard/${jobId}/`);
