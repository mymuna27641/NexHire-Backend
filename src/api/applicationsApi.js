import { apiRequest, qs } from "./client";

export const applyToJob = (payload) =>
  apiRequest("/applications/apply/", { method: "POST", body: payload });

export const listMyApplications = (params) =>
  apiRequest(`/applications/my-applications/${qs(params)}`);

export const getApplication = (id) => apiRequest(`/applications/${id}/`);

export const applicationDetail = getApplication;

export const jobApplicants = (jobId, params) =>
  apiRequest(`/applications/job/${jobId}/applicants/${qs(params)}`);

export const updateApplicationStatus = (id, payload) =>
  apiRequest(`/applications/${id}/status/`, {
    method: "PATCH",
    body: payload,
  });

export const recruiterAllApplications = (params) =>
  apiRequest(`/applications/recruiter/all/${qs(params)}`);
