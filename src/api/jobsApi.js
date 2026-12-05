import { apiRequest, qs } from "./client";

export const listJobs = (params) => apiRequest(`/jobs/${qs(params)}`);

export const getJob = (id) => apiRequest(`/jobs/${id}/`);

export const listMyJobs = () => apiRequest("/jobs/my-jobs/");

export const createJob = (payload) =>
  apiRequest("/jobs/", { method: "POST", body: payload });

export const updateJob = (id, payload) =>
  apiRequest(`/jobs/${id}/`, { method: "PUT", body: payload });

export const deleteJob = (id) =>
  apiRequest(`/jobs/${id}/`, { method: "DELETE" });
