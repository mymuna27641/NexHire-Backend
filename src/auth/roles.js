export const APPLICANT_ROLES = ["candidate", "applicant"];
export const DJANGO_ADMIN_ROLES = ["admin"];
export const RECRUITER_ROLES = ["recruiter", "organizer"];

export const VIEW_PATHS = {
  applicant: "/dashboard/",
  recruiter: "/recruiter/",
  login: "/",
  register: "/register/",
};

export const REGISTER_ROLE_OPTIONS = [
  {
    value: "candidate",
    label: "Applicant",
    summary: "Apply for jobs and track applications.",
    icon: "fa-user-graduate",
  },
  {
    value: "recruiter",
    label: "Recruiter",
    summary: "Post jobs and manage candidates.",
    icon: "fa-briefcase",
  },
];

export const normalizeRole = (role) => String(role || "").trim().toLowerCase();

export const getViewForRole = (role) => {
  const normalizedRole = normalizeRole(role);

  if (APPLICANT_ROLES.includes(normalizedRole)) return "applicant";
  if (RECRUITER_ROLES.includes(normalizedRole)) return "recruiter";

  return null;
};

export const isDjangoAdminRole = (role) =>
  DJANGO_ADMIN_ROLES.includes(normalizeRole(role));

export const getHomePathForRole = (role) => {
  const view = getViewForRole(role);
  return view ? VIEW_PATHS[view] : null;
};

export const getRegisterRoleOption = (role) =>
  REGISTER_ROLE_OPTIONS.find((option) => option.value === role) || null;
