import { apiRequest } from "./client";

export const getApplicantProfile = () => apiRequest("/profile/applicant/");

export const createApplicantProfile = (payload) =>
  apiRequest("/profile/applicant/", { method: "POST", body: payload });

export const updateApplicantProfile = (payload) =>
  apiRequest("/profile/applicant/", { method: "PUT", body: payload });

export const getRecruiterProfile = () => apiRequest("/profile/recruiter/");

export const createRecruiterProfile = (payload) =>
  apiRequest("/profile/recruiter/", { method: "POST", body: payload });

export const updateRecruiterProfile = (payload) =>
  apiRequest("/profile/recruiter/", { method: "PUT", body: payload });
