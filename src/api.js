// api.js — API client that connects React frontend to the Node.js backend

const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

// ─── Token helpers ─────────────────────────────────────────────────────────────
export const getToken = () => localStorage.getItem("gulf_admin_token");
export const setToken = (t) => localStorage.setItem("gulf_admin_token", t);
export const clearToken = () => localStorage.removeItem("gulf_admin_token");

// ─── Core fetch wrapper ────────────────────────────────────────────────────────
async function request(method, path, body = null, isFormData = false) {
  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!isFormData) headers["Content-Type"] = "application/json";

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

// ─── All API calls ─────────────────────────────────────────────────────────────
export const api = {
  // Auth
  login:            (email, password)           => request("POST",   "/auth/login",    { email, password }),
  getMe:            ()                          => request("GET",    "/auth/me"),
  changePassword:   (currentPassword, newPassword) => request("PUT", "/auth/password", { currentPassword, newPassword }),
  createAdmin:      (data)                      => request("POST",   "/auth/admin",    data),

  // Jobs (public)
  getJobs:          (params = {})               => request("GET",    "/jobs?" + new URLSearchParams(params)),
  getJob:           (id)                        => request("GET",    `/jobs/${id}`),

  // Jobs (admin)
  createJob:        (data)                      => request("POST",   "/jobs",          data),
  updateJob:        (id, data)                  => request("PUT",    `/jobs/${id}`,    data),
  setJobStatus:     (id, status)                => request("PATCH",  `/jobs/${id}/status`, { status }),
  deleteJob:        (id)                        => request("DELETE", `/jobs/${id}`),
  getJobCandidates: (id, params)                => request("GET",    `/jobs/${id}/candidates?` + new URLSearchParams(params || {})),

  // Candidates (public)
  submitApplication: (formData)                 => request("POST",   "/candidates",    formData, true),
  trackApplication:  (ref)                      => request("GET",    `/candidates/track/${ref}`),

  // Candidates (admin)
  getCandidates:    (params = {})               => request("GET",    "/candidates?" + new URLSearchParams(params)),
  getCandidate:     (id)                        => request("GET",    `/candidates/${id}`),
  updateStatus:     (id, status, admin_notes)   => request("PATCH",  `/candidates/${id}/status`, { status, admin_notes }),
  bulkUpdateStatus: (ids, status)               => request("POST",   "/candidates/bulk-status", { ids, status }),
  getStats:         ()                          => request("GET",    "/candidates/stats/summary"),
  getDocumentUrl:   (id, type)                  => `${BASE_URL}/candidates/${id}/documents/${type}`,
};

export default api;
