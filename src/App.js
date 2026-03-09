import { useState, useEffect, useCallback } from "react";

// ─── Theme ────────────────────────────────────────────────────────────────────
// Sky blue & white theme — primary palette
const darkTheme = {
  gold: "#38BDF8", goldLight: "#7DD3FC", goldDark: "#0284C7",
  bg: "#0C1A2E", card: "#132035", border: "#1E3A5F",
  accent: "#0EA5E9", accentLight: "#38BDF8",
  text: "#F0F8FF", muted: "#7BA7C4",
  danger: "#EF4444", success: "#22C55E",
};
const lightTheme = {
  gold: "#0284C7", goldLight: "#38BDF8", goldDark: "#0369A1",
  bg: "#F0F8FF", card: "#FFFFFF", border: "#BAE6FD",
  accent: "#0EA5E9", accentLight: "#38BDF8",
  text: "#0C1A2E", muted: "#4A7A9B",
  danger: "#EF4444", success: "#22C55E",
};

// ─── API ──────────────────────────────────────────────────────────────────────
const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";
const getToken = () => localStorage.getItem("gulf_admin_token");
const getCandToken = () => localStorage.getItem("gulf_cand_token");
const setToken = (t) => localStorage.setItem("gulf_admin_token", t);
const clearToken = () => localStorage.removeItem("gulf_admin_token");
const getAgentToken = () => localStorage.getItem("gulf_agent_token");
const setAgentToken = (t) => localStorage.setItem("gulf_agent_token", t);
const clearAgentToken = () => localStorage.removeItem("gulf_agent_token");
const getMedicalToken = () => localStorage.getItem("gulf_medical_token");
const setMedicalToken = (t) => localStorage.setItem("gulf_medical_token", t);
const clearMedicalToken = () => localStorage.removeItem("gulf_medical_token");


async function reqWithToken(method, path, body, isForm, token) {
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!isForm) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE_URL}${path}`, {
    method, headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

async function req(method, path, body = null, isForm = false, useAdminToken = true) {
  const headers = {};
  const token = useAdminToken ? getToken() : getCandToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!isForm) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE_URL}${path}`, {
    method, headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

// Agent and Medical portal API calls use their own tokens
const agentReq = (method, path, body = null, isForm = false) => reqWithToken(method, path, body, isForm, getAgentToken());
const medicalReq = (method, path, body = null, isForm = false) => reqWithToken(method, path, body, isForm, getMedicalToken());

const api = {
  // Admin auth
  adminLogin: (email, password) => req("POST", "/auth/login", { email, password }),
  getMe: () => req("GET", "/auth/me"),
  // Jobs
  getJobs: (params = {}) => req("GET", "/jobs?" + new URLSearchParams(params), null, false, false),
  getJob: (id) => req("GET", `/jobs/${id}`, null, false, false),
  createJob: (data) => req("POST", "/jobs", data),
  updateJob: (id, data) => req("PUT", `/jobs/${id}`, data),
  setJobStatus: (id, status) => req("PATCH", `/jobs/${id}/status`, { status }),
  deleteJob: (id) => req("DELETE", `/jobs/${id}`),
  // Candidates
  submitApplication: (formData) => req("POST", "/candidates", formData, true, false),
  trackApplication: (ref) => req("GET", `/candidates/track/${ref}`, null, false, false),
  editApplication: (ref, fd) => req("PATCH", `/candidates/edit/${ref}`, fd, true, false),
  getCandidatesByEmail: (email) => req("GET", `/candidates/find-by-email/${encodeURIComponent(email)}`, null, false, false),
  getCandidates: (params = {}) => req("GET", "/candidates?" + new URLSearchParams(params)),
  getCandidate: (id) => req("GET", `/candidates/${id}`),
  updateStatus: (id, status, admin_notes) => req("PATCH", `/candidates/${id}/status`, { status, admin_notes }),
  getStats: () => req("GET", "/candidates/stats/summary"),
  getDocumentUrl: (id, type, download = false) => `${BASE_URL}/candidates/${id}/documents/${type}?token=${getToken() || ''}${download ? '&download=1' : ''}`,
  setInterview: (id, data) => req("PATCH", `/candidates/${id}/interview`, data),
  bulkEmail: (data) => req("POST", "/candidates/bulk-email", data),
  bulkSms: (data) => req("POST", "/candidates/bulk-sms", data),
  updateDocs: (id, formData) => req("PUT", `/candidates/${id}/documents`, formData, true),
  getPlacementStats: () => req("GET", "/candidates/stats/placements"),
  // Agents (admin)
  getAgents: () => req("GET", "/agents"),
  createAgent: (data) => req("POST", "/agents", data),
  updateAgent: (id, data) => req("PATCH", `/agents/${id}`, data),
  resetAgentPassword: (id, pw) => req("POST", `/agents/${id}/reset-password`, { new_password: pw }),
  deleteAgent: (id) => req("DELETE", `/agents/${id}`),
  // Agent portal
  agentLogin: (email, password) => req("POST", "/agents/login", { email, password }),
  agentSubmitCandidate: (fd) => agentReq("POST", "/agents/submit-candidate", fd, true),
  agentMyCandidates: () => agentReq("GET", "/agents/my-candidates"),
  agentChangePassword: (data) => agentReq("POST", "/agents/change-password", data),
  // Medical (admin)
  getMedicals: (params = {}) => req("GET", "/medicals?" + new URLSearchParams(params)),
  getMedicalAccounts: () => req("GET", "/medicals/accounts"),
  createMedicalAccount: (data) => req("POST", "/medicals/accounts", data),
  toggleMedicalAccount: (id, active) => req("PATCH", `/medicals/accounts/${id}`, { active }),
  resetMedicalPassword: (id, pw) => req("POST", `/medicals/accounts/${id}/reset-password`, { new_password: pw }),
  // Medical portal
  medicalLogin: (email, password) => req("POST", "/medicals/login", { email, password }),
  medicalUpload: (fd) => medicalReq("POST", "/medicals/upload", fd, true),
  medicalMyRecords: () => medicalReq("GET", "/medicals/my-records"),
  medicalChangePassword: (data) => medicalReq("POST", "/medicals/change-password", data),
  getMedicalCertUrl: (id, download = false) => `${BASE_URL}/medicals/${id}/certificate?token=${getToken() || ''}${download ? '&download=1' : ''}`,
};

// ─── Global Styles ────────────────────────────────────────────────────────────
const makeStyles = (t) => `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Outfit:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${t.bg}; color: ${t.text}; font-family: 'Outfit', sans-serif; min-height: 100vh; transition: background 0.3s, color 0.3s; }
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: ${t.bg}; }
  ::-webkit-scrollbar-thumb { background: ${t.gold}; border-radius: 3px; }
  .serif { font-family: 'Cormorant Garamond', serif; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes shimmerLoad { 0%{background-position:-200% center} 100%{background-position:200% center} }
  .fadeUp { animation: fadeUp 0.45s ease forwards; }
  .skeleton { background: linear-gradient(90deg, ${t.border} 25%, ${t.card} 50%, ${t.border} 75%); background-size: 200% 100%; animation: shimmerLoad 1.4s infinite; border-radius: 8px; }
  input, select, textarea {
    background: ${t.bg}; border: 1px solid ${t.border}; color: ${t.text};
    font-family: 'Outfit', sans-serif; font-size: 14px; border-radius: 8px;
    padding: 10px 14px; width: 100%; outline: none; transition: border-color 0.2s, background 0.3s;
  }
  input:focus, select:focus, textarea:focus { border-color: ${t.gold}; }
  input::placeholder, textarea::placeholder { color: ${t.muted}; }
  select option { background: ${t.card}; color: ${t.text}; }
  label { font-size: 12px; font-weight: 500; color: ${t.muted}; letter-spacing: 0.08em; text-transform: uppercase; display: block; margin-bottom: 6px; }
  button { cursor: pointer; font-family: 'Outfit', sans-serif; border: none; outline: none; transition: all 0.2s; }
  /* ── Mobile (up to 640px) ── */
  @media (max-width: 640px) {
    .hide-mobile { display: none !important; }
    .stack-mobile { flex-direction: column !important; }
    .full-mobile { width: 100% !important; }
    .grid-1-mobile { grid-template-columns: 1fr !important; }
    .grid-2-mobile { grid-template-columns: 1fr 1fr !important; }
    .pad-mobile { padding: 16px !important; }
    .text-sm-mobile { font-size: 13px !important; }
    .no-margin-mobile { margin: 0 !important; }
    input, select, textarea { font-size: 16px !important; }
    .card-mobile { padding: 14px !important; border-radius: 12px !important; }
  }
  /* ── Tablet (641px–1024px) ── */
  @media (min-width: 641px) and (max-width: 1024px) {
    .hide-tablet { display: none !important; }
    .grid-1-tablet { grid-template-columns: 1fr !important; }
    .grid-2-tablet { grid-template-columns: 1fr 1fr !important; }
    .stack-tablet { flex-direction: column !important; }
    .full-tablet { width: 100% !important; }
  }
  /* ── Desktop (above 1024px) ── */
  @media (min-width: 1025px) { .hide-desktop { display: none !important; } }
  /* ── Any non-desktop ── */
  @media (max-width: 1024px) {
    .hide-mobile { display: none !important; }
    .sidebar-hidden { display: none !important; }
  }
  @media (min-width: 641px) { .hide-desktop { display: none !important; } }
`;

// ─── Shared UI ────────────────────────────────────────────────────────────────
const Btn = ({ children, variant = "primary", onClick, style, disabled, small, full }) => {
  const [hover, setHover] = useState(false);
  const t = window._gulfTheme || darkTheme;
  const base = {
    primary: { background: hover ? t.goldDark : `linear-gradient(135deg,${t.gold},${t.goldDark})`, color: "#fff", fontWeight: 600, boxShadow: hover ? `0 4px 20px ${t.gold}55` : `0 2px 10px ${t.gold}33` },
    outline: { background: hover ? t.gold + "18" : "transparent", border: `1px solid ${t.gold}`, color: t.gold },
    ghost: { background: hover ? t.border : "transparent", color: t.muted },
    danger: { background: hover ? "#dc2626" : t.danger, color: "#fff", fontWeight: 600 },
    success: { background: hover ? "#16a34a" : t.success, color: "#fff", fontWeight: 600 },
    whatsapp: { background: hover ? "#1a7a32" : "#25D366", color: "#fff", fontWeight: 600 },
  };
  return (
    <button onClick={onClick} disabled={disabled}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ padding: small ? "6px 14px" : "11px 24px", borderRadius: 8, fontSize: small ? 12 : 14,
        letterSpacing: "0.04em", opacity: disabled ? 0.5 : 1, width: full ? "100%" : undefined,
        ...base[variant], ...style }}>
      {children}
    </button>
  );
};

const Card = ({ children, style, onClick }) => {
  const t = window._gulfTheme || darkTheme;
  return (
    <div onClick={onClick} style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: 16, padding: "clamp(14px,3vw,24px)", ...style }}>
      {children}
    </div>
  );
};

const Badge = ({ children, color }) => {
  const t = window._gulfTheme || darkTheme;
  const colors = {
    gold: { bg: t.gold + "22", text: t.gold, border: t.gold + "44" },
    green: { bg: "#1A7A4A22", text: "#22C55E", border: "#4AE49A44" },
    red: { bg: "#C0392B22", text: "#E45A4A", border: "#E45A4A44" },
    blue: { bg: "#38BDF822", text: "#38BDF8", border: "#38BDF844" },
  };
  const c = colors[color] || colors.blue;
  return (
    <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
      letterSpacing: "0.06em", background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
      {children}
    </span>
  );
};

const Spinner = () => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: 40 }}>
    <div style={{ width: 36, height: 36, border: `3px solid #38BDF833`, borderTop: "3px solid #38BDF8",
      borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
  </div>
);

const SkeletonCard = () => {
  const t = window._gulfTheme || darkTheme;
  return (
    <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: 16, padding: 24 }}>
      <div className="skeleton" style={{ height: 20, width: "30%", marginBottom: 12 }} />
      <div className="skeleton" style={{ height: 28, width: "60%", marginBottom: 8 }} />
      <div className="skeleton" style={{ height: 16, width: "40%", marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 14, width: "100%", marginBottom: 6 }} />
      <div className="skeleton" style={{ height: 14, width: "80%" }} />
    </div>
  );
};

const Modal = ({ open, onClose, title, children }) => {
  const t = window._gulfTheme || darkTheme;
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000CC", zIndex: 1000,
      display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "0" }}
      onClick={onClose}>
      <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: "20px 20px 0 0", padding: "20px 16px",
        maxWidth: 640, width: "100%", maxHeight: "92vh", overflowY: "auto", animation: "fadeUp 0.3s ease" }}
        onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 className="serif" style={{ fontSize: 22, color: t.gold }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", color: t.muted, fontSize: 24, lineHeight: 1 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
};

const Field = ({ label, children }) => (
  <div style={{ marginBottom: 14 }}><label>{label}</label>{children}</div>
);

const ReviewSection = ({ title, children }) => {
  const t = window._gulfTheme || darkTheme;
  return (
    <div style={{ borderRadius: 10, border: `1px solid ${t.border}`, overflow: "hidden", marginBottom: 12 }}>
      <div style={{ padding: "8px 16px", background: t.gold + "11", fontSize: 11, fontWeight: 600, color: t.gold, letterSpacing: "0.08em" }}>{title.toUpperCase()}</div>
      <div>{children}</div>
    </div>
  );
};

const ReviewRow = ({ label, value }) => {
  const t = window._gulfTheme || darkTheme;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 16px", borderBottom: `1px solid ${t.border}` }}>
      <span style={{ fontSize: 12, color: t.muted }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 500 }}>{value || "—"}</span>
    </div>
  );
};

// Company logo placeholder (initials)
const CompanyLogo = ({ company, size = 48 }) => {
  const t = window._gulfTheme || darkTheme;
  const initials = company ? company.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase() : "?";
  const colors = ["#1A3A5C", "#2D6A4F", "#6B2737", "#4A3728", "#1A4A6B", "#5C3A1A"];
  const color = colors[company?.charCodeAt(0) % colors.length] || colors[0];
  return (
    <div style={{ width: size, height: size, borderRadius: 12, background: color, display: "flex",
      alignItems: "center", justifyContent: "center", fontSize: size * 0.33, fontWeight: 700,
      color: t.gold, border: `1px solid ${t.border}`, flexShrink: 0, letterSpacing: "0.05em" }}>
      {initials}
    </div>
  );
};

// ─── Nav ──────────────────────────────────────────────────────────────────────
const Nav = ({ page, onNavigate, darkMode, setDarkMode, candUser, onCandLogout }) => {
  const t = window._gulfTheme || darkTheme;
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div style={{ position: "sticky", top: 0, zIndex: 200, background: t.bg + "EE",
      backdropFilter: "blur(12px)", borderBottom: `1px solid ${t.border}`, padding: "10px clamp(12px,3vw,24px)",
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <button onClick={() => onNavigate("home")} style={{ background: "none", display: "flex", alignItems: "center", gap: 10 }}>
        <img src="/logo.png" alt="Royal Prince Agency"
          style={{ width: 34, height: 34, borderRadius: 8, objectFit: "cover" }}
          onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }} />
        <div style={{ width: 34, height: 34, borderRadius: 8, background: `linear-gradient(135deg,${t.gold},${t.goldDark})`,
          display: "none", alignItems: "center", justifyContent: "center", fontSize: 18 }}>👑</div>
        <span className="serif hide-mobile" style={{ fontSize: 18, color: t.text }}>Royal Prince Agency</span>
      </button>

      {/* Desktop nav */}
      <div className="hide-mobile" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Btn small variant="ghost" onClick={() => onNavigate("track")} style={{ color: t.muted }}>Track Application</Btn>
        <Btn small variant="ghost" onClick={() => onNavigate("resend-ref")} style={{ color: t.muted }}>Lost Reference?</Btn>
        <Btn small variant="ghost" onClick={() => onNavigate("agent-login")} style={{ color: t.muted }}>Agent Portal</Btn>
        <Btn small variant="ghost" onClick={() => onNavigate("medical-login")} style={{ color: t.muted }}>Medical Portal</Btn>
        {candUser
          ? <><span style={{ fontSize: 13, color: t.gold }}>👤 {candUser.full_name?.split(" ")[0]}</span>
              <Btn small variant="ghost" onClick={onCandLogout} style={{ color: t.muted }}>Logout</Btn></>
          : <Btn small variant="ghost" onClick={() => onNavigate("cand-login")} style={{ color: t.muted }}>Candidate Login</Btn>
        }
        <Btn small variant="outline" onClick={() => onNavigate("apply")}>Apply Now</Btn>
        <PortalsPicker onNavigate={onNavigate} />
        <button onClick={() => setDarkMode(d => !d)}
          style={{ background: t.border, border: "none", borderRadius: 20, padding: "6px 12px", fontSize: 16, cursor: "pointer" }}>
          {darkMode ? "☀️" : "🌙"}
        </button>
      </div>

      {/* Mobile hamburger */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }} className="hide-desktop">
        <button onClick={() => setDarkMode(d => !d)}
          style={{ background: t.border, border: "none", borderRadius: 20, padding: "5px 10px", fontSize: 14 }}>
          {darkMode ? "☀️" : "🌙"}
        </button>
        <button onClick={() => setMenuOpen(m => !m)}
          style={{ background: t.border, border: "none", borderRadius: 8, padding: "8px 12px", color: t.text, fontSize: 18 }}>
          ☰
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: t.card,
          borderBottom: `1px solid ${t.border}`, padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          {[["Track Application", "track"], ["Lost Reference?", "resend-ref"],
            ["Agent Portal", "agent-login"], ["Medical Portal", "medical-login"],
            ["Apply Now", "apply"],
            candUser ? null : ["Candidate Login", "cand-login"]
          ].filter(Boolean).map(([label, pg]) => (
            <button key={pg} onClick={() => { onNavigate(pg); setMenuOpen(false); }}
              style={{ background: "none", color: t.text, fontSize: 15, padding: "10px 0", borderBottom: `1px solid ${t.border}`, textAlign: "left" }}>
              {label}
            </button>
          ))}
          {candUser && <button onClick={() => { onCandLogout(); setMenuOpen(false); }}
            style={{ background: "none", color: t.danger, fontSize: 15, padding: "10px 0", textAlign: "left" }}>Logout</button>}
        </div>
      )}
    </div>
  );
};

// ─── Portals Picker ───────────────────────────────────────────────────────────
const PortalsPicker = ({ onNavigate }) => {
  const t = window._gulfTheme || darkTheme;
  const [open, setOpen] = useState(false);
  const portals = [
    { label: "👤 Candidate Portal", page: "cand-login", desc: "Track & manage your application" },
    { label: "🤝 Agent Portal", page: "agent-login", desc: "Submit candidates on behalf of clients" },
    { label: "🏥 Medical Portal", page: "medical-login", desc: "Upload medical results" },
  ];
  return (
    <div style={{ position: "relative" }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600,
          background: open ? t.gold + "22" : t.border, color: t.text,
          border: `1px solid ${open ? t.gold : t.border}`, cursor: "pointer" }}>
        🔲 Portals ▾
      </button>
      {open && (
        <div style={{ position: "absolute", top: "110%", right: 0, zIndex: 300,
          background: t.card, border: `1px solid ${t.border}`, borderRadius: 14,
          padding: 10, minWidth: 230, boxShadow: "0 8px 32px #00000044" }} className="fadeUp">
          <div style={{ fontSize: 11, color: t.muted, padding: "4px 10px 8px", fontWeight: 600, letterSpacing: "0.08em" }}>
            SELECT A PORTAL
          </div>
          {portals.map(p => (
            <button key={p.page} onClick={() => { onNavigate(p.page); setOpen(false); }}
              style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "flex-start",
                padding: "10px 12px", borderRadius: 8, background: "none", color: t.text,
                fontSize: 13, fontWeight: 600, marginBottom: 4, textAlign: "left",
                transition: "background 0.15s" }}
              onMouseEnter={e => e.currentTarget.style.background = t.gold + "11"}
              onMouseLeave={e => e.currentTarget.style.background = "none"}>
              {p.label}
              <span style={{ fontSize: 11, color: t.muted, fontWeight: 400, marginTop: 2 }}>{p.desc}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Loading Screen ───────────────────────────────────────────────────────────
const LoadingScreen = () => {
  const t = window._gulfTheme || darkTheme;
  return (
    <div style={{ position: "fixed", inset: 0, background: t.bg, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", zIndex: 9999, animation: "fadeUp 0.3s ease" }}>
      <div style={{ width: 64, height: 64, borderRadius: 16, background: `linear-gradient(135deg,${t.gold},${t.goldDark})`,
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, marginBottom: 20,
        animation: "spin 2s linear infinite" }}>🌍</div>
      <div className="serif" style={{ fontSize: 28, color: t.gold, marginBottom: 8 }}>Gulf Opportunities</div>
      <div style={{ fontSize: 13, color: t.muted }}>Loading...</div>
    </div>
  );
};

// ─── Landing Page ─────────────────────────────────────────────────────────────
const LandingPage = ({ onNavigate }) => {
  const t = window._gulfTheme || darkTheme;
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("all");

  useEffect(() => {
    api.getJobs().then(r => { setJobs(r.data || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const filtered = jobs.filter(j => {
    const q = search.toLowerCase();
    return (!q || j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q) || j.country.toLowerCase().includes(q))
      && (country === "all" || j.country === country);
  });
  const countries = [...new Set(jobs.map(j => j.country))];

  return (
    <div>
      {/* Hero */}
      <div style={{ position: "relative", overflow: "hidden", padding: "clamp(40px,8vw,70px) clamp(14px,4vw,20px) clamp(30px,5vw,50px)", textAlign: "center",
        background: `radial-gradient(ellipse 80% 60% at 50% 0%, ${t.accent}55 0%, transparent 70%), ${t.bg}` }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 60px, ${t.border} 60px, ${t.border} 61px)`, opacity: 0.2, pointerEvents: "none" }} />
        <div style={{ position: "relative", maxWidth: 700, margin: "0 auto" }} className="fadeUp">
          <div style={{ display: "inline-block", padding: "5px 18px", borderRadius: 30, border: `1px solid ${t.gold}44`,
            background: t.gold + "11", marginBottom: 18 }}>
            <span style={{ fontSize: 12, color: t.gold, letterSpacing: "0.12em", fontWeight: 500 }}>🌟 ROYAL PRINCE AGENCY LIMITED</span>
          </div>
          <h1 className="serif" style={{ fontSize: "clamp(32px,6vw,60px)", lineHeight: 1.1, marginBottom: 18, color: t.text }}>
            Your Gateway to the{" "}
            <span style={{ background: `linear-gradient(135deg,${t.gold},${t.goldLight})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Gulf Region</span>
          </h1>
          <p style={{ color: t.muted, fontSize: 16, lineHeight: 1.7, marginBottom: 32 }}>
            Connecting talented professionals with premium employers across UAE, Saudi Arabia, Qatar, Kuwait, Bahrain & Oman.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Btn onClick={() => onNavigate("apply")}>Browse & Apply for Jobs</Btn>
            <Btn variant="outline" onClick={() => onNavigate("track")}>Track My Application</Btn>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div style={{ background: t.gold + "11", borderTop: `1px solid ${t.gold}22`, borderBottom: `1px solid ${t.gold}22`, padding: "14px 20px" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(80px, 1fr))", gap: 12 }}>
          {[["Active Jobs", jobs.length || "—"], ["Countries", countries.length || "6"], ["Placed", "500+"], ["Partners", "40+"]].map(([label, val]) => (
            <div key={label} style={{ textAlign: "center", minWidth: 60 }}>
              <div className="serif" style={{ fontSize: "clamp(18px,4vw,26px)", color: t.gold, fontWeight: 700 }}>{val}</div>
              <div style={{ fontSize: 10, color: t.muted, letterSpacing: "0.08em" }}>{label.toUpperCase()}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Jobs */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "clamp(20px,4vw,40px) clamp(12px,3vw,20px)" }}>
        <h2 className="serif" style={{ fontSize: 30, marginBottom: 6, color: t.text }}>Available Positions</h2>
        <p style={{ color: t.muted, marginBottom: 24, fontSize: 14 }}>Click any job to apply</p>
        <div style={{ display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap" }}>
          <input placeholder="Search jobs, companies..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
          <select value={country} onChange={e => setCountry(e.target.value)} style={{ width: 160 }}>
            <option value="all">All Countries</option>
            {countries.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {loading ? (
          <div style={{ display: "grid", gap: 14 }}>{[1,2,3].map(i => <SkeletonCard key={i} />)}</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: 60, color: t.muted }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
            <p>No jobs match your search. Check back soon!</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            {filtered.map((job, i) => <JobCard key={job.id} job={job} onApply={() => onNavigate("apply", job)} delay={i * 0.07} />)}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ borderTop: `1px solid ${t.border}`, padding: 20, textAlign: "center", color: t.muted, fontSize: 12 }}>
        <p>© 2026 Royal Prince Agency Limited. All rights reserved.</p>
        <p style={{ marginTop: 8 }}>
          <button onClick={() => onNavigate("admin")} style={{ background: "none", color: t.muted, fontSize: 11, textDecoration: "underline" }}>Admin Portal</button>
        </p>
      </div>
    </div>
  );
};

// ─── WhatsApp Contact Picker ──────────────────────────────────────────────────
const WHATSAPP_NUMBERS = [
  { label: "Royal Prince 1", number: "254726347684" },
  { label: "Royal Prince 2", number: "254706428762" },
  { label: "Royal Prince 3", number: "254705665144" },
  { label: "Royal Prince 4", number: "254726345685" },
];

const WhatsAppPicker = ({ job }) => {
  const t = window._gulfTheme || darkTheme;
  const [open, setOpen] = useState(false);
  const msg = encodeURIComponent(`Hi, I'm interested in the ${job.title} position at ${job.company} (${job.country}). Please share more details.`);

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button onClick={e => { e.stopPropagation(); setOpen(o => !o); }}
        style={{ padding: "6px 14px", borderRadius: 8, background: "#25D366", color: "#fff",
          fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer" }}>
        💬 WhatsApp ▾
      </button>
      {open && (
        <div onClick={e => e.stopPropagation()}
          style={{ position: "absolute", bottom: "110%", left: 0, background: t.card,
            border: `1px solid ${t.border}`, borderRadius: 12, padding: 8, zIndex: 500,
            minWidth: 200, boxShadow: "0 8px 32px #00000044", animation: "fadeUp 0.2s ease" }}>
          <div style={{ fontSize: 11, color: t.muted, padding: "4px 10px 8px", fontWeight: 600, letterSpacing: "0.08em" }}>
            SELECT AN AGENT TO CONTACT
          </div>
          {WHATSAPP_NUMBERS.map(agent => (
            <a key={agent.number}
              href={`https://wa.me/${agent.number}?text=${msg}`}
              target="_blank" rel="noreferrer"
              onClick={() => setOpen(false)}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px",
                borderRadius: 8, textDecoration: "none", color: t.text, fontSize: 13,
                transition: "background 0.15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "#25D36622"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#25D36622",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>💬</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{agent.label}</div>
                <div style={{ fontSize: 11, color: t.muted }}>+{agent.number}</div>
              </div>
            </a>
          ))}
          <button onClick={() => setOpen(false)}
            style={{ width: "100%", padding: "6px", background: "none", color: t.muted,
              fontSize: 11, marginTop: 4, borderTop: `1px solid ${t.border}` }}>
            Close
          </button>
        </div>
      )}
    </div>
  );
};

const JobCard = ({ job, onApply, delay = 0 }) => {
  const t = window._gulfTheme || darkTheme;
  const [hover, setHover] = useState(false);

  return (
    <div className="fadeUp" style={{ animationDelay: `${delay}s`, animationFillMode: "both" }}>
      <Card style={{ transition: "all 0.2s", transform: hover ? "translateY(-2px)" : "none",
        boxShadow: hover ? `0 12px 40px ${t.gold}18` : "none",
        borderColor: hover ? t.gold + "55" : t.border, cursor: "pointer" }}
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
          <CompanyLogo company={job.company} size={48} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <Badge color="gold">{job.country}</Badge>
              <Badge color={job.slots_remaining > 0 ? "green" : "red"}>
                {job.slots_remaining > 0 ? `${job.slots_remaining} slots left` : "Full"}
              </Badge>
            </div>
            <h3 className="serif" style={{ fontSize: 20, marginBottom: 3, color: t.text }}>{job.title}</h3>
            <p style={{ color: t.muted, fontSize: 13, marginBottom: 8 }}>🏢 {job.company}</p>
            <p style={{ color: t.text, fontSize: 13, opacity: 0.75, lineHeight: 1.6, marginBottom: 10 }}>{(job.description || "").slice(0, 110)}...</p>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: t.goldLight }}>💰 {job.salary}</span>
              <span style={{ fontSize: 13, color: t.muted }}>🗓 {job.deadline}</span>
              <span style={{ fontSize: 13, color: t.muted }}>👥 {job.applied_count || 0}/{job.slots}</span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Btn small onClick={onApply}>Apply Now →</Btn>
              <WhatsAppPicker job={job} />
              <a href={`mailto:royalprinceagencyltd@gmail.com?subject=Enquiry: ${job.title} - ${job.country}`}
                style={{ display: "inline-block", padding: "6px 14px", borderRadius: 8,
                  background: t.border, color: t.muted, fontSize: 12, textDecoration: "none" }}>
                ✉️ Email
              </a>
            </div>
          </div>
          <div style={{ textAlign: "right", minWidth: 100 }} className="hide-mobile">
            <div style={{ fontSize: 11, color: t.muted, marginBottom: 4 }}>Commission</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: t.gold }}>{job.commission}</div>
          </div>
        </div>
      </Card>
    </div>
  );
};

// ─── Application Form ─────────────────────────────────────────────────────────
const ApplicationForm = ({ preselectedJob, onBack }) => {
  const t = window._gulfTheme || darkTheme;
  const [jobs, setJobs] = useState([]);
  const [step, setStep] = useState(1);
  const [selectedJob, setSelectedJob] = useState(preselectedJob || null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [refNum, setRefNum] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", nationality: "", dob: "",
    gender: "", education: "", experience: "", currentJob: "",
    address: "", passportNumber: "", passportExpiry: "",
    cv: null, photo: null, passportCopy: null, otherDocs: null, notes: "",
  });

  useEffect(() => { api.getJobs().then(r => setJobs(r.data?.filter(j => j.status === "open") || [])); }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const [editMode, setEditMode] = useState(false);
  const [editsRemaining, setEditsRemaining] = useState(3);

  const submit = async () => {
    setSubmitting(true); setError("");
    try {
      const fd = new FormData();
      fd.append("full_name", form.fullName);
      fd.append("email", form.email);
      fd.append("phone", form.phone);
      fd.append("nationality", form.nationality);
      fd.append("dob", form.dob);
      fd.append("gender", form.gender);
      fd.append("education", form.education);
      fd.append("experience", form.experience);
      fd.append("current_job", form.currentJob);
      fd.append("address", form.address);
      fd.append("passport_number", form.passportNumber);
      fd.append("passport_expiry", form.passportExpiry);
      fd.append("notes", form.notes);
      if (form.cv) fd.append("cv", form.cv);
      if (form.photo) fd.append("photo", form.photo);
      if (form.passportCopy) fd.append("passport_copy", form.passportCopy);
      if (form.otherDocs) fd.append("other_docs", form.otherDocs);

      if (editMode && refNum) {
        // Edit existing application
        const res = await api.editApplication(refNum, fd);
        setEditsRemaining(res.edits_remaining);
        setEditMode(false);
        setSubmitted(true);
      } else {
        // New application
        fd.append("job_id", selectedJob.id);
        const res = await api.submitApplication(fd);
        setRefNum(res.ref_number);
        setEditsRemaining(3);
        setSubmitted(true);
      }
    } catch (e) { setError(e.message); }
    setSubmitting(false);
  };

  const canProceed1 = !!selectedJob;
  const canProceed2 = form.fullName && form.email && form.phone && form.nationality && form.dob && form.gender;
  const canProceed3 = !!form.cv;
  const steps = ["Select Job", "Personal Info", "Documents", "Review"];

  if (submitted) return (
    <div style={{ maxWidth: 540, margin: "40px auto", padding: 20, textAlign: "center" }} className="fadeUp">
      <div style={{ fontSize: 60, marginBottom: 12 }}>🎉</div>
      <h2 className="serif" style={{ fontSize: 30, color: t.gold, marginBottom: 8 }}>{editMode ? "Application Updated!" : "Application Submitted!"}</h2>
      <p style={{ color: t.muted, marginBottom: 20, lineHeight: 1.7 }}>
        Your application for <strong style={{ color: t.text }}>{selectedJob.title}</strong> at <strong style={{ color: t.text }}>{selectedJob.company}</strong> has been received.
      </p>

      {/* Big Reference Card - saveable */}
      <div id="ref-card" style={{ background: `linear-gradient(135deg, ${t.accent}, #0A1628)`,
        border: `2px solid ${t.gold}`, borderRadius: 20, padding: "28px 24px", marginBottom: 16,
        boxShadow: `0 0 40px ${t.gold}22` }}>
        <div style={{ fontSize: 11, color: t.gold, letterSpacing: "0.15em", marginBottom: 10, fontWeight: 600 }}>
          🏆 YOUR REFERENCE NUMBER
        </div>
        <div style={{ fontSize: 44, fontWeight: 700, color: t.gold, letterSpacing: "0.15em",
          fontFamily: "Cormorant Garamond, serif", marginBottom: 8 }}>{refNum}</div>
        <div style={{ fontSize: 12, color: "#aaa", marginBottom: 16 }}>Royal Prince Agency Limited</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ fontSize: 12, color: "#aaa" }}>📋 Position: <span style={{ color: "#fff" }}>{selectedJob.title}</span></div>
          <div style={{ fontSize: 12, color: "#aaa" }}>🌍 Country: <span style={{ color: "#fff" }}>{selectedJob.country}</span></div>
        </div>
        <div style={{ marginTop: 12, fontSize: 11, color: "#888" }}>Applied: {new Date().toLocaleDateString()}</div>
      </div>

      {/* Instruction box */}
      <div style={{ background: t.gold + "11", border: `1px solid ${t.gold}33`, borderRadius: 12,
        padding: "12px 16px", marginBottom: 20, textAlign: "left" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: t.gold, marginBottom: 6 }}>⚠️ IMPORTANT — SAVE YOUR REFERENCE NUMBER</div>
        <div style={{ fontSize: 12, color: t.muted, lineHeight: 1.8 }}>
          • You need this number to <strong style={{ color: t.text }}>track your application</strong><br/>
          • A confirmation email has been sent to <strong style={{ color: t.text }}>{form.email}</strong><br/>
          • Screenshot this page or copy the number below<br/>
          • Contact us on WhatsApp if you lose it
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 12 }}>
        <Btn variant="outline" onClick={() => {
          navigator.clipboard.writeText(refNum);
          alert("Reference number copied! ✓");
        }}>📋 Copy Reference</Btn>

        <Btn variant="outline" onClick={() => {
          const el = document.getElementById("ref-card");
          if (el) {
            const text = `Royal Prince Agency Limited
Reference: ${refNum}
Position: ${selectedJob.title} - ${selectedJob.country}
Applied: ${new Date().toLocaleDateString()}

Track at: http://localhost:3000`;
            const blob = new Blob([text], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = `RPA-${refNum}.txt`; a.click();
            URL.revokeObjectURL(url);
          }
        }}>💾 Save as File</Btn>

        <a href={`https://wa.me/${WHATSAPP_NUMBERS[0].number}?text=${encodeURIComponent(
          "Hello Royal Prince Agency,\n\nI have successfully applied for the " + selectedJob.title + " position in " + selectedJob.country + ".\n\nMy Reference Number is: " + refNum + "\n\nPlease confirm receipt of my application. Thank you.")}`}
          target="_blank" rel="noreferrer"
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            padding: "11px 16px", borderRadius: 8, background: "#25D366",
            color: "#fff", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
          💬 Send to WhatsApp
        </a>

        <a href={`mailto:royalprinceagencyltd@gmail.com?subject=Application Confirmation - ${refNum}&body=${encodeURIComponent(
          "Hello Royal Prince Agency,\n\nI have applied for the " + selectedJob.title + " position in " + selectedJob.country + ".\n\nMy Reference Number is: " + refNum + "\n\nPlease confirm receipt. Thank you.")}`}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            padding: "11px 16px", borderRadius: 8, background: t.border,
            color: t.text, fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
          ✉️ Send via Email
        </a>
      </div>

      <div style={{ marginTop: 10, padding: "10px 14px", borderRadius: 10,
        background: t.gold + "11", border: `1px solid ${t.gold}33`, textAlign: "center" }}>
        <div style={{ fontSize: 12, color: t.muted, marginBottom: 8 }}>
          Need to correct something? You can edit your submission up to <strong style={{ color: t.gold }}>3 times</strong>.
        </div>
        <Btn small variant="outline" onClick={() => { setSubmitted(false); setEditMode(true); setStep(2); }}>✏️ Edit My Submission ({editsRemaining} edit{editsRemaining !== 1 ? "s" : ""} left)</Btn>
      </div>
      <Btn full onClick={onBack} variant="ghost" style={{ color: t.muted, marginTop: 10 }}>← Back to Jobs</Btn>
    </div>
  );

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "clamp(16px,4vw,36px) clamp(12px,3vw,20px)" }}>
      <button onClick={onBack} style={{ background: "none", color: t.muted, fontSize: 13, marginBottom: 20 }}>← Back to Jobs</button>
      {editMode && (
        <div style={{ padding: "10px 16px", borderRadius: 10, background: t.gold + "11",
          border: `1px solid ${t.gold}33`, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }} className="fadeUp">
          <div style={{ fontSize: 20 }}>✏️</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: t.gold }}>Editing Submission — Ref: {refNum}</div>
            <div style={{ fontSize: 12, color: t.muted }}>{editsRemaining} edit{editsRemaining !== 1 ? "s" : ""} remaining after this. Only changed fields and files will be updated.</div>
          </div>
        </div>
      )}
      <h1 className="serif" style={{ fontSize: 30, marginBottom: 6, color: t.gold }}>{editMode ? "Edit Your Application" : "Apply for a Position"}</h1>
      <p style={{ color: t.muted, fontSize: 13, marginBottom: 28 }}>Fill in your details accurately.</p>

      {/* Steps */}
      <div style={{ display: "flex", marginBottom: 32, gap: 0 }}>
        {steps.map((s, i) => (
          <div key={s} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, fontWeight: 600,
              background: step > i+1 ? t.gold : step === i+1 ? `linear-gradient(135deg,${t.gold},${t.goldDark})` : t.border,
              color: step >= i+1 ? "#0A0A0F" : t.muted }}>
              {step > i+1 ? "✓" : i+1}
            </div>
            <div style={{ fontSize: 10, marginTop: 5, color: step === i+1 ? t.gold : t.muted }}>{s}</div>
          </div>
        ))}
      </div>

      <Card>
        {/* Step 1 */}
        {step === 1 && (
          <div className="fadeUp">
            <h3 className="serif" style={{ fontSize: 20, marginBottom: 16, color: t.text }}>Select a Job</h3>
            <div style={{ display: "grid", gap: 10 }}>
              {jobs.map(job => (
                <div key={job.id} onClick={() => setSelectedJob(job)}
                  style={{ padding: 14, borderRadius: 12, cursor: "pointer",
                    border: `2px solid ${selectedJob?.id === job.id ? t.gold : t.border}`,
                    background: selectedJob?.id === job.id ? t.gold + "11" : t.bg, transition: "all 0.2s",
                    display: "flex", gap: 12, alignItems: "center" }}>
                  <CompanyLogo company={job.company} size={40} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: t.text }}>{job.title}</div>
                    <div style={{ fontSize: 12, color: t.muted }}>{job.company} · {job.country} · {job.salary}</div>
                  </div>
                  <Badge color="gold">{job.commission}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="fadeUp">
            <h3 className="serif" style={{ fontSize: 20, marginBottom: 16, color: t.text }}>Personal Information</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }} className="grid-1-mobile">
              <div style={{ gridColumn: "1/-1" }}>
                <Field label="Full Name *"><input value={form.fullName} onChange={e => set("fullName", e.target.value)} placeholder="As on passport" /></Field>
              </div>
              <Field label="Email *"><input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="your@email.com" /></Field>
              <Field label="Phone *"><input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+254 700 000 000" /></Field>
              <Field label="Nationality *"><input value={form.nationality} onChange={e => set("nationality", e.target.value)} placeholder="e.g. Kenyan" /></Field>
              <Field label="Date of Birth *"><input type="date" value={form.dob} onChange={e => set("dob", e.target.value)} /></Field>
              <Field label="Gender *">
                <select value={form.gender} onChange={e => set("gender", e.target.value)}>
                  <option value="">Select...</option>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </Field>
              <Field label="Education">
                <select value={form.education} onChange={e => set("education", e.target.value)}>
                  <option value="">Select...</option>
                  <option>Certificate</option><option>Diploma</option><option>Bachelor's Degree</option>
                  <option>Master's Degree</option><option>PhD</option>
                </select>
              </Field>
              <div style={{ gridColumn: "1/-1" }}>
                <Field label="Years of Experience"><input value={form.experience} onChange={e => set("experience", e.target.value)} placeholder="e.g. 5 years in construction" /></Field>
              </div>
              <Field label="Current Job Title"><input value={form.currentJob} onChange={e => set("currentJob", e.target.value)} placeholder="e.g. Site Engineer" /></Field>
              <Field label="Passport Number"><input value={form.passportNumber} onChange={e => set("passportNumber", e.target.value)} placeholder="A1234567" /></Field>
              <Field label="Passport Expiry"><input type="date" value={form.passportExpiry} onChange={e => set("passportExpiry", e.target.value)} /></Field>
              <div style={{ gridColumn: "1/-1" }}>
                <Field label="Address"><textarea rows={2} value={form.address} onChange={e => set("address", e.target.value)} placeholder="Your current address" /></Field>
              </div>
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="fadeUp">
            <h3 className="serif" style={{ fontSize: 20, marginBottom: 6, color: t.text }}>Upload Documents</h3>
            <p style={{ color: t.muted, fontSize: 13, marginBottom: 16 }}>PDF, JPG, PNG, DOC accepted. Max 10MB each.</p>
            {selectedJob?.requirements?.length > 0 && (
              <div style={{ background: t.accent + "33", border: `1px solid ${t.accentLight}44`, borderRadius: 10, padding: 14, marginBottom: 20 }}>
                <div style={{ fontSize: 11, color: t.goldLight, fontWeight: 600, marginBottom: 6 }}>📋 REQUIREMENTS FOR {selectedJob?.title?.toUpperCase()}</div>
                {selectedJob.requirements.map((r, i) => <div key={i} style={{ fontSize: 13, color: t.muted, padding: "2px 0" }}>• {r}</div>)}
              </div>
            )}
            <div style={{ display: "grid", gap: 12 }}>
              {[
                { field: "cv", label: "CV / Resume *", note: "PDF preferred" },
                { field: "photo", label: "Passport Photo", note: "JPG/PNG, white background" },
                { field: "passportCopy", label: "Passport Copy", note: "All data pages" },
                { field: "otherDocs", label: "Other Certificates", note: "Education, licenses, etc." },
              ].map(d => (
                <div key={d.field} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px",
                  borderRadius: 10, background: t.bg, border: `1px solid ${form[d.field] ? t.gold + "55" : t.border}` }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: t.text }}>{d.label}</div>
                    <div style={{ fontSize: 11, color: t.muted }}>{d.note}</div>
                  </div>
                  {form[d.field] ? (
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 12, color: t.gold }}>✓ {form[d.field].name}</span>
                      <button onClick={() => set(d.field, null)} style={{ background: "none", color: t.muted, fontSize: 18 }}>×</button>
                    </div>
                  ) : (
                    <label style={{ all: "unset", cursor: "pointer" }}>
                      <div style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${t.border}`, fontSize: 12, color: t.muted }}>Choose File</div>
                      <input type="file" style={{ display: "none" }} onChange={e => set(d.field, e.target.files[0] || null)} />
                    </label>
                  )}
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16 }}>
              <Field label="Additional Notes">
                <textarea rows={3} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Any additional information..." />
              </Field>
            </div>
          </div>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <div className="fadeUp">
            <h3 className="serif" style={{ fontSize: 20, marginBottom: 16, color: t.text }}>Review Application</h3>
            <ReviewSection title="Position">
              <ReviewRow label="Job" value={selectedJob?.title} />
              <ReviewRow label="Company" value={selectedJob?.company} />
              <ReviewRow label="Country" value={selectedJob?.country} />
              <ReviewRow label="Commission" value={selectedJob?.commission} />
            </ReviewSection>
            <ReviewSection title="Personal">
              <ReviewRow label="Name" value={form.fullName} />
              <ReviewRow label="Email" value={form.email} />
              <ReviewRow label="Phone" value={form.phone} />
              <ReviewRow label="Nationality" value={form.nationality} />
              <ReviewRow label="Passport" value={form.passportNumber} />
            </ReviewSection>
            <ReviewSection title="Documents">
              <ReviewRow label="CV" value={form.cv?.name || "Not uploaded"} />
              <ReviewRow label="Photo" value={form.photo?.name || "Not uploaded"} />
              <ReviewRow label="Passport Copy" value={form.passportCopy?.name || "Not uploaded"} />
            </ReviewSection>
            {error && <div style={{ color: "#E45A4A", fontSize: 13, marginTop: 12 }}>{error}</div>}
            <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: t.gold + "11", border: `1px solid ${t.gold}33`, fontSize: 13, color: t.muted, lineHeight: 1.7 }}>
              By submitting you confirm all information is accurate and agree to the commission of <strong style={{ color: t.gold }}>{selectedJob?.commission}</strong>.
            </div>
          </div>
        )}

        {/* Nav */}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
          <Btn variant="outline" onClick={() => step > 1 ? setStep(s => s - 1) : onBack()}>{step === 1 ? "Cancel" : "← Back"}</Btn>
          {step < 4
            ? <Btn disabled={(step===1&&!canProceed1)||(step===2&&!canProceed2)||(step===3&&!canProceed3)} onClick={() => setStep(s => s+1)}>Continue →</Btn>
            : <Btn onClick={submit} disabled={submitting}>{submitting ? "Submitting..." : "Submit Application ✓"}</Btn>
          }
        </div>
      </Card>
    </div>
  );
};


// ─── Resend Reference Page ────────────────────────────────────────────────────
const ResendRefPage = ({ onBack }) => {
  const t = window._gulfTheme || darkTheme;
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");

  const search = async () => {
    if (!email.trim()) return;
    setLoading(true); setError(""); setResults([]);
    try {
      const res = await api.getCandidatesByEmail(email.trim().toLowerCase());
      if (res.data && res.data.length > 0) {
        setResults(res.data);
        setDone(true);
      } else {
        setError("No applications found for this email address.");
      }
    } catch (e) {
      setError("No applications found for this email address.");
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 500, margin: "60px auto", padding: 20 }} className="fadeUp">
      <button onClick={onBack} style={{ background: "none", color: t.muted, fontSize: 13, marginBottom: 20 }}>← Back</button>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 48, marginBottom: 10 }}>🔍</div>
        <h2 className="serif" style={{ fontSize: 28, color: t.gold }}>Find My Reference</h2>
        <p style={{ color: t.muted, fontSize: 13, marginTop: 6 }}>Enter the email you used when applying</p>
      </div>
      <Card>
        {!done ? (
          <>
            <Field label="Your Email Address">
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="the email you applied with"
                onKeyDown={e => e.key === "Enter" && search()} />
            </Field>
            {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{error}</div>}
            <Btn full onClick={search} disabled={loading}>{loading ? "Searching..." : "Find My Reference Number"}</Btn>
            <p style={{ textAlign: "center", fontSize: 12, color: t.muted, marginTop: 14, lineHeight: 1.7 }}>
              Can't find it? Contact us on WhatsApp with your full name and the job you applied for.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 10, flexWrap: "wrap" }}>
              {WHATSAPP_NUMBERS.map(a => (
                <a key={a.number} href={`https://wa.me/${a.number}?text=${encodeURIComponent("Hello, I lost my reference number. My name is [YOUR NAME] and I applied for [JOB TITLE].")}`}
                  target="_blank" rel="noreferrer"
                  style={{ padding: "6px 12px", borderRadius: 8, background: "#25D36622",
                    color: "#25D366", fontSize: 11, textDecoration: "none", fontWeight: 600 }}>
                  💬 {a.label}
                </a>
              ))}
            </div>
          </>
        ) : (
          <div className="fadeUp">
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
              <div style={{ color: t.muted, fontSize: 13 }}>Found {results.length} application(s) for <strong style={{ color: t.text }}>{email}</strong></div>
            </div>
            {results.map(r => (
              <div key={r.ref_number} style={{ padding: 16, borderRadius: 12, border: `1px solid ${t.gold}44`,
                background: t.gold + "08", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, color: t.text, marginBottom: 4 }}>{r.job_title} — {r.job_country}</div>
                    <div style={{ fontSize: 12, color: t.muted }}>Applied: {new Date(r.applied_at).toLocaleDateString()}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 10, color: t.muted, marginBottom: 2 }}>REFERENCE</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: t.gold, letterSpacing: "0.1em" }}>{r.ref_number}</div>
                    <button onClick={() => { navigator.clipboard.writeText(r.ref_number); alert("Copied! ✓"); }}
                      style={{ fontSize: 11, color: t.gold, background: "none", marginTop: 4, textDecoration: "underline" }}>
                      Copy
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <Btn full variant="outline" onClick={() => { setDone(false); setEmail(""); setResults([]); }} style={{ marginTop: 8 }}>
              Search Again
            </Btn>
          </div>
        )}
      </Card>
    </div>
  );
};

// ─── Track Application ────────────────────────────────────────────────────────
const TrackPage = ({ onBack }) => {
  const t = window._gulfTheme || darkTheme;
  const [ref, setRef] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const search = async () => {
    if (!ref.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const res = await api.trackApplication(ref.trim().toUpperCase());
      setResult(res.data);
    } catch (e) { setError(e.message); }
    setLoading(false); setSearched(true);
  };

  const statusColor = { pending: "blue", reviewing: "gold", shortlisted: "green", rejected: "red", placed: "green" };
  const statusLabel = { pending: "Pending Review", reviewing: "Under Review 🔍", shortlisted: "Shortlisted ⭐", rejected: "Not Suitable", placed: "Placed 🎉" };

  return (
    <div style={{ maxWidth: 520, margin: "60px auto", padding: 20 }}>
      <button onClick={onBack} style={{ background: "none", color: t.muted, fontSize: 13, marginBottom: 20, display: "block" }}>← Back to Home</button>
      <h2 className="serif" style={{ fontSize: 30, color: t.gold, marginBottom: 8 }}>Track Application</h2>
      <p style={{ color: t.muted, marginBottom: 28, fontSize: 14 }}>Enter your reference number to check your status.</p>
      <Card>
        <Field label="Reference Number">
          <input value={ref} onChange={e => setRef(e.target.value)} placeholder="e.g. GOR-AB3X4Y"
            onKeyDown={e => e.key === "Enter" && search()} />
        </Field>
        <Btn full onClick={search} disabled={loading}>{loading ? "Searching..." : "Search"}</Btn>
        {searched && !result && !loading && (
          <div style={{ marginTop: 16, textAlign: "center", color: t.muted, fontSize: 14 }}>
            {error || "No application found for this reference number."}
          </div>
        )}
        {result && (
          <div style={{ marginTop: 20 }} className="fadeUp">
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <Badge color={statusColor[result.status] || "blue"}>{statusLabel[result.status] || result.status}</Badge>
            </div>
            <ReviewSection title="Application Details">
              <ReviewRow label="Name" value={result.full_name} />
              <ReviewRow label="Position" value={result.job_title} />
              <ReviewRow label="Country" value={result.country} />
              <ReviewRow label="Applied On" value={new Date(result.applied_at).toLocaleDateString()} />
              <ReviewRow label="Reference" value={result.ref_number} />
            </ReviewSection>
          </div>
        )}
      </Card>
    </div>
  );
};

// ─── Candidate Login / Dashboard ──────────────────────────────────────────────
const CandidateLogin = ({ onLogin, onBack }) => {
  const t = window._gulfTheme || darkTheme;
  const [ref, setRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async () => {
    if (!ref.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await api.trackApplication(ref.trim().toUpperCase());
      if (res.data) { onLogin(res.data); }
      else setError("No application found.");
    } catch (e) { setError(e.message || "Not found."); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 440, margin: "80px auto", padding: 20 }} className="fadeUp">
      <button onClick={onBack} style={{ background: "none", color: t.muted, fontSize: 13, marginBottom: 20 }}>← Back</button>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 48, marginBottom: 10 }}>👤</div>
        <h2 className="serif" style={{ fontSize: 28, color: t.gold }}>Candidate Portal</h2>
        <p style={{ color: t.muted, fontSize: 13, marginTop: 6 }}>Enter your reference number to access your dashboard</p>
      </div>
      <Card>
        <Field label="Reference Number">
          <input value={ref} onChange={e => setRef(e.target.value)} placeholder="e.g. GOR-AB3X4Y"
            onKeyDown={e => e.key === "Enter" && login()} />
        </Field>
        {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{error}</div>}
        <Btn full onClick={login} disabled={loading}>{loading ? "Checking..." : "Access My Dashboard"}</Btn>
        <p style={{ textAlign: "center", fontSize: 12, color: t.muted, marginTop: 12 }}>
          Don't have a reference? <button onClick={onBack} style={{ background: "none", color: t.gold, fontSize: 12, textDecoration: "underline" }}>Apply for a job first</button>
        </p>
      </Card>
    </div>
  );
};

const CandidateDashboard = ({ user, onLogout, onNavigate }) => {
  const t = window._gulfTheme || darkTheme;
  const [data, setData] = useState(user);
  const [loading, setLoading] = useState(false);
  const [showWaPicker, setShowWaPicker] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try { const res = await api.trackApplication(user.ref_number); setData(res.data); }
    catch (e) {}
    setLoading(false);
  };

  const statusColor = { pending: "blue", reviewing: "gold", shortlisted: "green", rejected: "red", placed: "green" };
  const statusLabel = { pending: "⏳ Pending Review", reviewing: "🔍 Under Review", shortlisted: "⭐ Shortlisted!", rejected: "📋 Not Suitable", placed: "🎉 Placed!" };

  const timeline = [
    { key: "pending", label: "Application Received", icon: "📥" },
    { key: "reviewing", label: "Under Review", icon: "🔍" },
    { key: "shortlisted", label: "Shortlisted", icon: "⭐" },
    { key: "placed", label: "Placed", icon: "🎉" },
  ];
  const statusOrder = ["pending", "reviewing", "shortlisted", "placed"];
  const currentIdx = statusOrder.indexOf(data.status);

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "clamp(16px,4vw,36px) clamp(12px,3vw,20px)" }} className="fadeUp">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 className="serif" style={{ fontSize: 28, color: t.gold }}>My Dashboard</h2>
          <p style={{ color: t.muted, fontSize: 13 }}>Welcome back, {data.full_name?.split(" ")[0]}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn small variant="outline" onClick={refresh} disabled={loading}>{loading ? "..." : "🔄 Refresh"}</Btn>
          <Btn small variant="ghost" onClick={onLogout} style={{ color: t.muted }}>Logout</Btn>
        </div>
      </div>

      {/* Status Card */}
      <Card style={{ marginBottom: 16, textAlign: "center" }}>
        <div style={{ marginBottom: 12 }}>
          <Badge color={statusColor[data.status] || "blue"}>{statusLabel[data.status] || data.status}</Badge>
        </div>
        <div className="serif" style={{ fontSize: 22, color: t.text, marginBottom: 4 }}>{data.job_title}</div>
        <div style={{ color: t.muted, fontSize: 13 }}>{data.company} · {data.country}</div>

        {/* Timeline */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 24, gap: 0, overflowX: "auto", paddingBottom: 8 }}>
          {timeline.map((step, i) => {
            const done = statusOrder.indexOf(data.status) >= i;
            const active = statusOrder.indexOf(data.status) === i;
            return (
              <div key={step.key} style={{ display: "flex", alignItems: "center" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 70 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center",
                    justifyContent: "center", fontSize: 16,
                    background: done ? `linear-gradient(135deg,${t.gold},${t.goldDark})` : t.border,
                    border: active ? `2px solid ${t.gold}` : "none",
                    boxShadow: active ? `0 0 0 4px ${t.gold}22` : "none" }}>
                    {done ? step.icon : "○"}
                  </div>
                  <div style={{ fontSize: 9, color: done ? t.gold : t.muted, marginTop: 5, textAlign: "center", lineHeight: 1.3 }}>{step.label}</div>
                </div>
                {i < timeline.length - 1 && (
                  <div style={{ width: 30, height: 2, background: currentIdx > i ? t.gold : t.border, marginBottom: 20 }} />
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Details */}
      <ReviewSection title="Application Details">
        <ReviewRow label="Reference Number" value={data.ref_number} />
        <ReviewRow label="Applied On" value={new Date(data.applied_at).toLocaleDateString()} />
        <ReviewRow label="Email" value={data.email} />
        {data.status_updated_at && <ReviewRow label="Last Updated" value={new Date(data.status_updated_at).toLocaleDateString()} />}
        <ReviewRow label="Edits Used" value={`${data.edit_count || 0} / 3`} />
      </ReviewSection>

      {/* Edit Application */}
      {["pending","reviewing"].includes(data.status) && (data.edit_count || 0) < 3 && (
        <EditApplicationForm candidate={data} onDone={refresh} />
      )}
      {(data.edit_count || 0) >= 3 && (
        <div style={{ padding: "12px 16px", borderRadius: 10, background: "#EF444411",
          border: "1px solid #EF444433", marginTop: 16, fontSize: 13, color: "#EF4444" }}>
          ⚠️ You have used all 3 edits for this application.
        </div>
      )}
      {!["pending","reviewing"].includes(data.status) && (data.edit_count || 0) < 3 && (
        <div style={{ padding: "12px 16px", borderRadius: 10, background: t.gold + "11",
          border: `1px solid ${t.gold}33`, marginTop: 16, fontSize: 13, color: t.muted }}>
          ✋ Editing is no longer available — your application is being processed.
        </div>
      )}

      <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
        <Btn variant="outline" onClick={() => onNavigate("apply")}>Apply for Another Job</Btn>
        <Btn variant="ghost" onClick={() => onNavigate("home")} style={{ color: t.muted }}>Browse Jobs</Btn>
      </div>

      {/* WhatsApp Help */}
      <div style={{ marginTop: 12, position: "relative" }}>
        <button onClick={() => setShowWaPicker(s => !s)}
          style={{ width: "100%", padding: 13, borderRadius: 12, border: "none", cursor: "pointer",
            background: "linear-gradient(135deg,#25D366,#1da851)", color: "#fff",
            fontWeight: 600, fontSize: 14, boxShadow: "0 4px 16px #25D36633" }}>
          💬 Chat with Us on WhatsApp
        </button>
        {showWaPicker && (
          <div style={{ position: "absolute", bottom: "110%", left: 0, right: 0, zIndex: 100,
            background: t.card, border: `1px solid ${t.border}`, borderRadius: 12,
            padding: 12, boxShadow: "0 8px 32px #00000044" }} className="fadeUp">
            <div style={{ fontSize: 12, color: t.muted, marginBottom: 10, fontWeight: 600, letterSpacing: "0.08em" }}>SELECT AN AGENT TO CHAT WITH</div>
            {WHATSAPP_NUMBERS.map(n => (
              <a key={n.number}
                href={`https://wa.me/${n.number}?text=${encodeURIComponent("Hello Royal Prince Agency, I have a question about my application.\nReference: " + data.ref_number + "\nName: " + data.full_name)}`}
                target="_blank" rel="noreferrer"
                onClick={() => setShowWaPicker(false)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                  borderRadius: 8, marginBottom: 6, background: "#25D36611",
                  color: t.text, textDecoration: "none", fontSize: 13 }}>
                <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#25D366",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>💬</div>
                <div style={{ fontWeight: 600 }}>+{n.number}</div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Edit Application Form (inline in dashboard) ──────────────────────────────
const EditApplicationForm = ({ candidate, onDone }) => {
  const t = window._gulfTheme || darkTheme;
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    full_name: candidate.full_name || "",
    phone: candidate.phone || "",
    email: candidate.email || "",
    nationality: candidate.nationality || "",
    passport_number: candidate.passport_number || "",
    notes: candidate.notes || "",
  });
  const [files, setFiles] = useState({ cv: null, photo: null, passport_copy: null });
  const editsLeft = 3 - (candidate.edit_count || 0);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true); setError(""); setSuccess("");
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (files.cv) fd.append("cv", files.cv);
      if (files.photo) fd.append("photo", files.photo);
      if (files.passport_copy) fd.append("passport_copy", files.passport_copy);
      const res = await api.editApplication(candidate.ref_number, fd);
      setSuccess(res.message);
      setFiles({ cv: null, photo: null, passport_copy: null });
      setOpen(false);
      onDone();
    } catch (e) { setError(e.message); }
    setSaving(false);
  };

  return (
    <div style={{ marginTop: 16 }}>
      {!open ? (
        <button onClick={() => setOpen(true)}
          style={{ width: "100%", padding: "12px", borderRadius: 10,
            border: `2px dashed ${t.gold}55`, background: t.gold + "08",
            color: t.gold, fontSize: 13, fontWeight: 600, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          ✏️ Edit My Submission
          <span style={{ padding: "2px 8px", borderRadius: 20, background: t.gold + "22",
            fontSize: 11, fontWeight: 700 }}>{editsLeft} edit{editsLeft !== 1 ? "s" : ""} left</span>
        </button>
      ) : (
        <div style={{ padding: 18, borderRadius: 12, border: `1px solid ${t.gold}44`,
          background: t.gold + "06" }} className="fadeUp">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 600, color: t.gold, fontSize: 14 }}>✏️ Edit Application — {candidate.ref_number}</div>
              <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>
                {editsLeft} edit{editsLeft !== 1 ? "s" : ""} remaining. Only fill in what you want to change.
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{ background: "none", color: t.muted, fontSize: 20 }}>×</button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }} className="grid-1-mobile">
            <Field label="Full Name"><input value={form.full_name} onChange={e => set("full_name", e.target.value)} /></Field>
            <Field label="Phone"><input value={form.phone} onChange={e => set("phone", e.target.value)} /></Field>
            <Field label="Email"><input type="email" value={form.email} onChange={e => set("email", e.target.value)} /></Field>
            <Field label="Nationality"><input value={form.nationality} onChange={e => set("nationality", e.target.value)} /></Field>
            <Field label="Passport Number"><input value={form.passport_number} onChange={e => set("passport_number", e.target.value)} /></Field>
          </div>
          <Field label="Notes"><textarea rows={2} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Any updates or additional info..." /></Field>

          <div style={{ fontSize: 12, color: t.gold, fontWeight: 600, margin: "8px 0 10px", letterSpacing: "0.08em" }}>📎 UPDATE DOCUMENTS (optional)</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8, marginBottom: 14 }}>
            {[["cv","📄 CV"],["photo","🖼️ Photo"],["passport_copy","🛂 Passport"]].map(([key, label]) => (
              <label key={key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                padding: 10, borderRadius: 8, border: `1.5px dashed ${files[key] ? t.gold : t.border}`,
                cursor: "pointer", background: files[key] ? t.gold + "08" : "none" }}>
                <div style={{ fontSize: 18 }}>{files[key] ? "✅" : label.split(" ")[0]}</div>
                <div style={{ fontSize: 10, color: files[key] ? t.gold : t.muted, textAlign: "center" }}>
                  {files[key] ? files[key].name.slice(0, 14) + "..." : label.split(" ")[1]}
                </div>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" style={{ display: "none" }}
                  onChange={e => setFiles(f => ({ ...f, [key]: e.target.files[0] || null }))} />
              </label>
            ))}
          </div>

          {error && <div style={{ color: "#EF4444", fontSize: 13, marginBottom: 10 }}>{error}</div>}
          {success && <div style={{ color: "#22C55E", fontSize: 13, marginBottom: 10 }}>{success}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <Btn onClick={save} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Btn>
            <Btn variant="outline" onClick={() => setOpen(false)}>Cancel</Btn>
          </div>
        </div>
      )}
    </div>
  );
};


// ─── Document Viewer Modal ────────────────────────────────────────────────────
const CandidateModal = ({ candidate, onClose, onStatusChange }) => {
  const t = window._gulfTheme || darkTheme;
  const [previewDoc, setPreviewDoc] = useState(null); // { type, label, url }
  const [previewLoading, setPreviewLoading] = useState(false);

  if (!candidate) return null;

  const docs = [
    { type: "cv", label: "CV / Resume", icon: "📄", pathKey: "cv_path" },
    { type: "photo", label: "Passport Photo", icon: "🖼️", pathKey: "photo_path" },
    { type: "passport", label: "Passport Copy", icon: "🛂", pathKey: "passport_copy_path" },
    { type: "other", label: "Other Docs", icon: "📎", pathKey: "other_docs_path" },
  ].filter(d => candidate[d.pathKey]);

  const isImage = (type) => type === "photo";
  const isPdf = (path) => path && path.toLowerCase().endsWith(".pdf");

  const openPreview = (doc) => {
    setPreviewLoading(true);
    setPreviewDoc({ ...doc, url: api.getDocumentUrl(candidate.id, doc.type), candidateId: candidate.id });
    setTimeout(() => setPreviewLoading(false), 800);
  };


  return (
    <>
      {/* Main profile modal */}
      <Modal open={!previewDoc} onClose={onClose} title="Candidate Profile">
        <div>
          {/* Header */}
          <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 20 }}>
            <CompanyLogo company={candidate.full_name} size={52} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 18, color: t.text }}>{candidate.full_name}</div>
              <div style={{ fontSize: 13, color: t.muted }}>{candidate.email} · {candidate.phone}</div>
              <div style={{ marginTop: 4 }}>
                <Badge color={{ pending:"blue", reviewing:"gold", shortlisted:"green", rejected:"red", placed:"green" }[candidate.status]||"blue"}>
                  {candidate.status}
                </Badge>
              </div>
            </div>
          </div>

          {/* Details */}
          <ReviewSection title="Personal Details">
            {[
              ["Nationality", candidate.nationality], ["Date of Birth", candidate.dob],
              ["Gender", candidate.gender], ["Education", candidate.education],
              ["Experience", candidate.experience], ["Current Job", candidate.current_job],
              ["Passport No.", candidate.passport_number], ["Passport Expiry", candidate.passport_expiry],
              ["Address", candidate.address],
            ].map(([l, v]) => <ReviewRow key={l} label={l} value={v} />)}
          </ReviewSection>

          <ReviewSection title="Application">
            {[
              ["Job", candidate.job_title], ["Country", candidate.job_country],
              ["Reference", candidate.ref_number],
              ["Applied", new Date(candidate.applied_at).toLocaleDateString()],
            ].map(([l, v]) => <ReviewRow key={l} label={l} value={v} />)}
          </ReviewSection>

          {/* Documents */}
          {docs.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 11, color: t.gold, marginBottom: 10, fontWeight: 600, letterSpacing: "0.08em" }}>
                📁 DOCUMENTS ({docs.length} uploaded)
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {docs.map(doc => (
                  <div key={doc.type} style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "10px 14px", borderRadius: 10, background: t.bg, border: `1px solid ${t.border}`,
                    flexWrap: "wrap", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: t.gold + "18",
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                        {doc.icon}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13, color: t.text }}>{doc.label}</div>
                        <div style={{ fontSize: 11, color: t.muted }}>
                          {isImage(doc.type) ? "Image file" : isPdf(candidate[doc.pathKey]) ? "PDF document" : "Document"}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {/* View button */}
                      <button onClick={() => openPreview(doc)}
                        style={{ padding: "7px 14px", borderRadius: 8, background: t.gold + "18",
                          color: t.gold, fontSize: 12, fontWeight: 600, border: `1px solid ${t.gold}44`,
                          cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                        👁️ View
                      </button>
                      {/* Download button */}
                      <a href={api.getDocumentUrl(candidate.id, doc.type)}
                        download target="_blank" rel="noreferrer"
                        style={{ padding: "7px 14px", borderRadius: 8, background: t.border,
                          color: t.muted, fontSize: 12, fontWeight: 600, textDecoration: "none",
                          display: "flex", alignItems: "center", gap: 5 }}>
                        ⬇️ Download
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {docs.length === 0 && (
            <div style={{ marginTop: 14, padding: 14, borderRadius: 10, background: t.bg,
              border: `1px solid ${t.border}`, textAlign: "center", color: t.muted, fontSize: 13 }}>
              📭 No documents uploaded by this candidate
            </div>
          )}

          {/* Notes */}
          {candidate.notes && (
            <div style={{ marginTop: 14, padding: 12, borderRadius: 8, background: t.bg }}>
              <div style={{ fontSize: 11, color: t.muted, marginBottom: 4 }}>NOTES</div>
              <div style={{ fontSize: 13, lineHeight: 1.6 }}>{candidate.notes}</div>
            </div>
          )}

          {/* WhatsApp + Interview */}
          <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <a href={`https://wa.me/${candidate.phone?.replace(/[^0-9]/g,'')}?text=${encodeURIComponent("Hello " + candidate.full_name + ", this is Royal Prince Agency regarding your application for " + candidate.job_title + " in " + candidate.job_country + ". Your reference is " + candidate.ref_number + ".")}`}
              target="_blank" rel="noreferrer"
              style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6,
                padding:"10px", borderRadius:8, background:"#25D366", color:"#fff",
                fontSize:12, fontWeight:700, textDecoration:"none" }}>
              💬 WhatsApp Candidate
            </a>
            <a href={`mailto:${candidate.email}?subject=Application Update - ${candidate.ref_number}&body=${encodeURIComponent("Dear " + candidate.full_name + ", we are writing regarding your application for " + candidate.job_title + " in " + candidate.job_country + ". Reference: " + candidate.ref_number + ". Best regards, Royal Prince Agency Limited.")}`}
              style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6,
                padding:"10px", borderRadius:8, background:(window._gulfTheme||darkTheme).border,
                color:(window._gulfTheme||darkTheme).text, fontSize:12, fontWeight:600, textDecoration:"none" }}>
              ✉️ Email Candidate
            </a>
          </div>

          {/* Interview Scheduling */}
          <InterviewScheduler candidate={candidate} onSave={async (data) => {
            await api.setInterview(candidate.id, data);
            onStatusChange(candidate.id, "reviewing");
          }} />

          {/* Status update */}
          <div style={{ marginTop: 16 }}>
            <Field label="Update Status">
              <select value={candidate.status}
                onChange={async e => { await onStatusChange(candidate.id, e.target.value); }}
                style={{ width: "100%" }}>
                {["pending","reviewing","shortlisted","placed","rejected"].map(s =>
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                )}
              </select>
            </Field>
          </div>
        </div>
      </Modal>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div style={{ position: "fixed", inset: 0, background: "#000000EE", zIndex: 2000,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16 }}
          onClick={() => setPreviewDoc(null)}>
          <div style={{ background: t.card, borderRadius: 16, width: "100%", maxWidth: 860,
            maxHeight: "92vh", display: "flex", flexDirection: "column", overflow: "hidden",
            animation: "fadeUp 0.25s ease" }}
            onClick={e => e.stopPropagation()}>

            {/* Preview header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "14px 20px", borderBottom: `1px solid ${t.border}`, flexShrink: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 18 }}>{previewDoc.icon}</span>
                <div>
                  <div style={{ fontWeight: 600, color: t.text, fontSize: 14 }}>{previewDoc.label}</div>
                  <div style={{ fontSize: 11, color: t.muted }}>{candidate.full_name}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <a href={api.getDocumentUrl(candidate.id, previewDoc.type, true)}
                  target="_blank" rel="noreferrer"
                  style={{ padding: "7px 14px", borderRadius: 8, background: t.gold,
                    color: "#0A0A0F", fontSize: 12, fontWeight: 700, textDecoration: "none" }}>
                  ⬇️ Download
                </a>
                <a href={api.getDocumentUrl(candidate.id, previewDoc.type)}
                  target="_blank" rel="noreferrer"
                  style={{ padding: "7px 14px", borderRadius: 8, background: t.border,
                    color: t.muted, fontSize: 12, fontWeight: 600, textDecoration: "none" }}>
                  🔗 Open in Tab
                </a>
                <button onClick={() => setPreviewDoc(null)}
                  style={{ background: "none", color: t.muted, fontSize: 24, lineHeight: 1, padding: "0 4px" }}>×</button>
              </div>
            </div>

            {/* Preview content */}
            <div style={{ flex: 1, overflow: "auto", padding: 16, display: "flex",
              alignItems: "center", justifyContent: "center", background: "#0A0A0F", minHeight: 400 }}>
              {previewLoading ? (
                <Spinner />
              ) : isImage(previewDoc.type) ? (
                <img src={previewDoc.url} alt={previewDoc.label}
                  style={{ maxWidth: "100%", maxHeight: "70vh", objectFit: "contain", borderRadius: 8 }}
                  onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }} />
              ) : (
                <iframe src={previewDoc.url} title={previewDoc.label}
                  style={{ width: "100%", height: "70vh", border: "none", borderRadius: 8, background: "#fff" }}
                  onError={() => {}} />
              )}
              {/* Fallback if file can not be previewed */}
              <div style={{ display: "none", flexDirection: "column", alignItems: "center",
                justifyContent: "center", gap: 12, color: t.muted, padding: 40, textAlign: "center" }}>
                <div style={{ fontSize: 48 }}>📄</div>
                <div style={{ fontSize: 14 }}>This file type cannot be previewed directly.</div>
                <a href={previewDoc.url} download target="_blank" rel="noreferrer"
                  style={{ padding: "10px 20px", borderRadius: 8, background: t.gold,
                    color: "#0A0A0F", fontWeight: 700, textDecoration: "none" }}>
                  ⬇️ Download to View
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};


// ─── Interview Scheduler ──────────────────────────────────────────────────────
const InterviewScheduler = ({ candidate, onSave }) => {
  const t = window._gulfTheme || darkTheme;
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(candidate.interview_date || "");
  const [time, setTime] = useState(candidate.interview_time || "");
  const [venue, setVenue] = useState(candidate.interview_venue || "");
  const [notes, setNotes] = useState(candidate.interview_notes || "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await onSave({ interview_date: date, interview_time: time, interview_venue: venue, interview_notes: notes });
      setOpen(false);
    } catch(e) { alert(e.message); }
    setSaving(false);
  };

  return (
    <div style={{ marginTop: 12 }}>
      {candidate.interview_date ? (
        <div style={{ padding: "10px 14px", borderRadius: 10, background: t.gold + "11",
          border: `1px solid ${t.gold}33`, display: "flex", justifyContent: "space-between",
          alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <div style={{ fontSize: 11, color: t.gold, fontWeight: 600, marginBottom: 2 }}>📅 INTERVIEW SCHEDULED</div>
            <div style={{ fontSize: 13, color: t.text }}>{candidate.interview_date} at {candidate.interview_time}</div>
            {candidate.interview_venue && <div style={{ fontSize: 12, color: t.muted }}>{candidate.interview_venue}</div>}
          </div>
          <button onClick={() => setOpen(o => !o)} style={{ background: "none", color: t.gold, fontSize: 12, textDecoration: "underline" }}>
            Edit
          </button>
        </div>
      ) : (
        <button onClick={() => setOpen(o => !o)}
          style={{ width: "100%", padding: "10px", borderRadius: 8, border: `1px dashed ${t.gold}55`,
            background: "none", color: t.gold, fontSize: 13, cursor: "pointer" }}>
          📅 Schedule Interview
        </button>
      )}
      {open && (
        <div style={{ marginTop: 10, padding: 14, borderRadius: 10, background: t.bg,
          border: `1px solid ${t.border}` }} className="fadeUp">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Interview Date"><input type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
            <Field label="Interview Time"><input type="time" value={time} onChange={e => setTime(e.target.value)} /></Field>
          </div>
          <Field label="Venue / Location"><input value={venue} onChange={e => setVenue(e.target.value)} placeholder="e.g. Nairobi Office, Room 3 / Zoom" /></Field>
          <Field label="Notes for Candidate"><textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="What to bring, dress code, etc." /></Field>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Btn small variant="outline" onClick={() => setOpen(false)}>Cancel</Btn>
            <Btn small onClick={save} disabled={!date || saving}>{saving ? "Saving..." : "Save & Notify"}</Btn>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Placement Tracker ────────────────────────────────────────────────────────
const PlacementTracker = ({ candidates, jobs }) => {
  const t = window._gulfTheme || darkTheme;
  const placed = candidates.filter(c => c.status === "placed");

  const parseAmount = (str) => {
    if (!str) return 0;
    const num = parseFloat((str || "").replace(/[^0-9.]/g, ""));
    return isNaN(num) ? 0 : num;
  };

  const totalCommission = placed.reduce((sum, c) => {
    const job = jobs.find(j => j.id === c.job_id);
    return sum + parseAmount(job?.commission);
  }, 0);

  const byJob = jobs.map(j => {
    const jobPlaced = placed.filter(c => c.job_id === j.id);
    return { ...j, placed_count: jobPlaced.length, commission_earned: jobPlaced.length * parseAmount(j.commission) };
  }).filter(j => j.placed_count > 0).sort((a, b) => b.placed_count - a.placed_count);

  return (
    <div>
      <h2 className="serif" style={{ fontSize: 26, marginBottom: 20, color: t.text }}>💰 Placement Tracker</h2>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginBottom: 28 }}>
        {[
          { label: "Total Placed", val: placed.length, color: "#38BDF8", icon: "🎉" },
          { label: "Total Commission", val: `KES ${totalCommission.toLocaleString()}`, color: t.gold, icon: "💰" },
          { label: "Active Jobs", val: jobs.filter(j => j.status === "open").length, color: "#6AB4FF", icon: "💼" },
          { label: "Conversion Rate", val: candidates.length > 0 ? Math.round((placed.length / candidates.length) * 100) + "%" : "0%", color: t.gold, icon: "📈" },
        ].map(s => (
          <Card key={s.label} style={{ textAlign: "center", padding: 16 }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{s.icon}</div>
            <div className="serif" style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 10, color: t.muted, marginTop: 4 }}>{s.label.toUpperCase()}</div>
          </Card>
        ))}
      </div>

      {/* Commission by job */}
      <h3 className="serif" style={{ fontSize: 20, marginBottom: 14, color: t.text }}>Commission by Job</h3>
      {byJob.length === 0 ? (
        <Card style={{ textAlign: "center", padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📋</div>
          <p style={{ color: t.muted }}>No placements yet. Mark candidates as "Placed" to track commissions.</p>
        </Card>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {byJob.map(j => (
            <Card key={j.id} style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <CompanyLogo company={j.company} size={40} />
                  <div>
                    <div style={{ fontWeight: 600, color: t.text }}>{j.title}</div>
                    <div style={{ fontSize: 12, color: t.muted }}>{j.company} · {j.country}</div>
                    <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>
                      {j.placed_count} placed · KES {parseAmount(j.commission).toLocaleString()} per placement
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 10, color: t.muted }}>COMMISSION EARNED</div>
                  <div className="serif" style={{ fontSize: 24, fontWeight: 700, color: t.gold }}>
                    KES {j.commission_earned.toLocaleString()}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Recently placed */}
      {placed.length > 0 && (
        <>
          <h3 className="serif" style={{ fontSize: 20, margin: "24px 0 14px", color: t.text }}>Recently Placed</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {placed.slice(0, 10).map(c => {
              const job = jobs.find(j => j.id === c.job_id) || {};
              return (
                <Card key={c.id} style={{ padding: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: t.text }}>{c.full_name}</div>
                      <div style={{ fontSize: 12, color: t.muted }}>{job.title} · {job.country} · {c.ref_number}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ color: t.gold, fontWeight: 700 }}>{job.commission}</div>
                      <div style={{ fontSize: 11, color: t.muted }}>{c.status_updated_at ? new Date(c.status_updated_at).toLocaleDateString() : ""}</div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

// ─── Bulk Email Panel ─────────────────────────────────────────────────────────
const BulkEmailPanel = ({ candidates, jobs, onRefresh }) => {
  const t = window._gulfTheme || darkTheme;
  const [filterStatus, setFilterStatus] = useState("shortlisted");
  const [filterJob, setFilterJob] = useState("all");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [selected, setSelected] = useState([]);

  const filtered = candidates.filter(c =>
    (filterStatus === "all" || c.status === filterStatus) &&
    (filterJob === "all" || c.job_id === filterJob)
  );

useEffect(() => {
  setSelected(filtered.map(c => c.id));
}, [filterStatus, filterJob, candidates.length, filtered]);

  const toggleSelect = (id) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const toggleAll = () => setSelected(selected.length === filtered.length ? [] : filtered.map(c => c.id));

  const send = async () => {
    if (!subject || !message) return alert("Please fill in subject and message.");
    if (selected.length === 0) return alert("No candidates selected.");
    setSending(true);
    try {
      await api.bulkEmail({ ids: selected, subject, message });
      setSent(true);
      setTimeout(() => setSent(false), 4000);
    } catch(e) { alert(e.message); }
    setSending(false);
  };

  const templates = [
    { label: "Interview Invite", subject: "Interview Invitation - Royal Prince Agency", body: "Dear Candidate, we are pleased to invite you for an interview regarding your application. Please confirm your availability by replying to this email or contacting us on WhatsApp. Best regards, Royal Prince Agency Limited" },
    { label: "Documents Required", subject: "Additional Documents Required", body: "Dear Candidate, thank you for your application. We require the following additional documents to proceed: 1. Updated CV, 2. Academic certificates, 3. Professional references. Please submit these at your earliest convenience. Best regards, Royal Prince Agency Limited" },
    { label: "Shortlisted", subject: "Congratulations - You Have Been Shortlisted!", body: "Dear Candidate, we are pleased to inform you that you have been shortlisted for the position you applied for. Our team will contact you shortly with next steps. Best regards, Royal Prince Agency Limited" },
    { label: "Update Status", subject: "Application Status Update", body: "Dear Candidate, this is an update regarding your job application with Royal Prince Agency Limited. We appreciate your patience and will keep you informed of any developments. Best regards, Royal Prince Agency Limited" },
  ];

  return (
    <div>
      <h2 className="serif" style={{ fontSize: 26, marginBottom: 6, color: t.text }}>📧 Bulk Email</h2>
      <p style={{ color: t.muted, fontSize: 13, marginBottom: 24 }}>Send emails to multiple candidates at once.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 20, alignItems: "start" }} className="grid-1-mobile">
        {/* Left: candidate selector */}
        <div>
          <Card style={{ padding: 16, marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: t.gold, fontWeight: 600, marginBottom: 10 }}>FILTER RECIPIENTS</div>
            <Field label="Status">
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="all">All Statuses</option>
                {["pending","reviewing","shortlisted","placed","rejected"].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Job">
              <select value={filterJob} onChange={e => setFilterJob(e.target.value)}>
                <option value="all">All Jobs</option>
                {jobs.map(j => <option key={j.id} value={j.id}>{j.title} – {j.country}</option>)}
              </select>
            </Field>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: t.muted }}>{selected.length} of {filtered.length} selected</span>
              <button onClick={toggleAll} style={{ background: "none", color: t.gold, fontSize: 12, textDecoration: "underline" }}>
                {selected.length === filtered.length ? "Deselect All" : "Select All"}
              </button>
            </div>
            <div style={{ maxHeight: 260, overflowY: "auto", display: "grid", gap: 6 }}>
              {filtered.map(c => (
                <label key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                  borderRadius: 8, background: selected.includes(c.id) ? t.gold + "11" : t.bg,
                  border: `1px solid ${selected.includes(c.id) ? t.gold + "44" : t.border}`, cursor: "pointer" }}>
                  <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggleSelect(c.id)}
                    style={{ width: "auto", accentColor: t.gold }} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: t.text }}>{c.full_name}</div>
                    <div style={{ fontSize: 11, color: t.muted }}>{c.job_title} · {c.status}</div>
                  </div>
                </label>
              ))}
              {filtered.length === 0 && <p style={{ color: t.muted, fontSize: 12, padding: 10 }}>No candidates match filters.</p>}
            </div>
          </Card>
        </div>

        {/* Right: compose */}
        <div>
          <Card style={{ padding: 16 }}>
            <div style={{ fontSize: 12, color: t.gold, fontWeight: 600, marginBottom: 10 }}>COMPOSE EMAIL</div>
            <div style={{ fontSize: 11, color: t.muted, marginBottom: 10 }}>Quick templates:</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              {templates.map(tpl => (
                <button key={tpl.label} onClick={() => { setSubject(tpl.subject); setMessage(tpl.body); }}
                  style={{ padding: "5px 10px", borderRadius: 6, background: t.border,
                    color: t.muted, fontSize: 11, border: "none", cursor: "pointer" }}>
                  {tpl.label}
                </button>
              ))}
            </div>
            <Field label="Subject *"><input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject line" /></Field>
            <Field label="Message *">
              <textarea rows={8} value={message} onChange={e => setMessage(e.target.value)}
                placeholder="Write your message here..." style={{ resize: "vertical" }} />
            </Field>
            <div style={{ fontSize: 11, color: t.muted, marginBottom: 12 }}>
              💡 The candidate's name and reference number will be added automatically to each email.
            </div>
            {sent && (
              <div style={{ padding: "10px 14px", borderRadius: 8, background: "#1A7A4A22",
                border: "1px solid #4AE49A44", color: "#22C55E", fontSize: 13, marginBottom: 12, textAlign: "center" }}>
                ✅ Emails sent to {selected.length} candidate(s) successfully!
              </div>
            )}
            <Btn full onClick={send} disabled={sending || selected.length === 0}>
              {sending ? `Sending to ${selected.length} candidates...` : `📧 Send to ${selected.length} Candidate(s)`}
            </Btn>
          </Card>
        </div>
      </div>
    </div>
  );
};



// ─── Bulk SMS Panel ───────────────────────────────────────────────────────────
const BulkSMSPanel = ({ candidates, jobs }) => {
  const t = window._gulfTheme || darkTheme;
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterJob, setFilterJob] = useState("all");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [selected, setSelected] = useState([]);
  const [smsResult, setSmsResult] = useState(null);

  const filtered = candidates.filter(c =>
    (filterStatus === "all" || c.status === filterStatus) &&
    (filterJob === "all" || c.job_id === filterJob) &&
    c.phone
  );

 useEffect(() => {
  setSelected(filtered.map(c => c.id));
}, [filterStatus, filterJob, candidates.length, filtered]);

  const toggleSelect = (id) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const toggleAll = () => setSelected(selected.length === filtered.length ? [] : filtered.map(c => c.id));

  const selectedCandidates = candidates.filter(c => selected.includes(c.id) && c.phone);

  const templates = [
    { label: "Interview Invite", body: "Hello [NAME], you are invited for an interview. Please contact Royal Prince Agency for details. Ref: [REF]" },
    { label: "Shortlisted", body: "Congratulations [NAME]! You have been shortlisted for [JOB]. Royal Prince Agency will contact you shortly. Ref: [REF]" },
    { label: "Docs Required", body: "Hello [NAME], please submit your documents to proceed with your application at Royal Prince Agency. Ref: [REF]" },
    { label: "Status Update", body: "Hello [NAME], your application at Royal Prince Agency has been updated. Please log in to check your status. Ref: [REF]" },
  ];

  const sendSMS = async () => {
    if (!message.trim()) { alert("Please write a message first."); return; }
    if (selectedCandidates.length === 0) { alert("No candidates selected."); return; }
    setSending(true); setSmsResult(null);
    try {
      const res = await api.bulkSms({ ids: selected, message });
      setSmsResult(res);
      setSent(true);
      setTimeout(() => setSent(false), 6000);
    } catch(e) { alert(e.message); }
    setSending(false);
  };

  const sendViaWhatsApp = () => {
    if (!message.trim()) { alert("Please write a message first."); return; }
    if (selectedCandidates.length === 0) { alert("No candidates selected."); return; }
    selectedCandidates.forEach((c, i) => {
      const personalised = message
        .replace(/\[NAME\]/g, c.full_name?.split(" ")[0] || c.full_name)
        .replace(/\[REF\]/g, c.ref_number)
        .replace(/\[JOB\]/g, c.job_title);
      setTimeout(() => {
        window.open(`https://wa.me/${c.phone?.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(personalised)}`, "_blank");
      }, i * 500);
    });
    setSent(true);
    setTimeout(() => setSent(false), 4000);
  };

  const charCount = message.length;
  const smsCount = Math.ceil(charCount / 160) || 1;

  return (
    <div>
      <h2 className="serif" style={{ fontSize: 26, marginBottom: 6, color: t.text }}>📱 Bulk SMS</h2>
      <p style={{ color: t.muted, fontSize: 13, marginBottom: 24 }}>Send WhatsApp messages to multiple candidates at once.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 20, alignItems: "start" }} className="grid-1-mobile">
        {/* Left: candidate selector */}
        <div>
          <Card style={{ padding: 16, marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: t.gold, fontWeight: 600, marginBottom: 10 }}>FILTER RECIPIENTS</div>
            <Field label="Status">
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="all">All Statuses</option>
                {["pending","reviewing","shortlisted","placed","rejected"].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Job">
              <select value={filterJob} onChange={e => setFilterJob(e.target.value)}>
                <option value="all">All Jobs</option>
                {jobs.map(j => <option key={j.id} value={j.id}>{j.title} – {j.country}</option>)}
              </select>
            </Field>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: t.muted }}>{selected.length} of {filtered.length} selected</span>
              <button onClick={toggleAll} style={{ background: "none", color: t.gold, fontSize: 12, textDecoration: "underline" }}>
                {selected.length === filtered.length ? "Deselect All" : "Select All"}
              </button>
            </div>
            <div style={{ maxHeight: 260, overflowY: "auto", display: "grid", gap: 6 }}>
              {filtered.map(c => (
                <label key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                  borderRadius: 8, background: selected.includes(c.id) ? t.gold + "11" : t.bg,
                  border: `1px solid ${selected.includes(c.id) ? t.gold + "44" : t.border}`, cursor: "pointer" }}>
                  <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggleSelect(c.id)}
                    style={{ width: "auto", accentColor: t.gold }} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: t.text }}>{c.full_name}</div>
                    <div style={{ fontSize: 11, color: t.muted }}>📞 {c.phone} · {c.status}</div>
                  </div>
                </label>
              ))}
              {filtered.length === 0 && <p style={{ color: t.muted, fontSize: 12, padding: 10 }}>No candidates with phone numbers match filters.</p>}
            </div>
          </Card>
        </div>

        {/* Right: compose */}
        <div>
          <Card style={{ padding: 16 }}>
            <div style={{ fontSize: 12, color: t.gold, fontWeight: 600, marginBottom: 10 }}>COMPOSE MESSAGE</div>
            <div style={{ fontSize: 11, color: t.muted, marginBottom: 10 }}>Quick templates:</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              {templates.map(tpl => (
                <button key={tpl.label} onClick={() => setMessage(tpl.body)}
                  style={{ padding: "5px 10px", borderRadius: 6, background: t.border,
                    color: t.muted, fontSize: 11, border: "none", cursor: "pointer" }}>
                  {tpl.label}
                </button>
              ))}
            </div>
            <Field label="Message *">
              <textarea rows={6} value={message} onChange={e => setMessage(e.target.value)}
                placeholder="Write your message... Use [NAME], [REF], [JOB] for personalisation."
                style={{ resize: "vertical" }} />
            </Field>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: t.muted, marginBottom: 12 }}>
              <span>💡 [NAME], [REF], [JOB] will be personalised per candidate</span>
              <span>{charCount} chars · {smsCount} SMS</span>
            </div>
            {sent && smsResult && (
              <div style={{ padding: "10px 14px", borderRadius: 8, background: "#1A7A4A22",
                border: "1px solid #4AE49A44", color: "#22C55E", fontSize: 13, marginBottom: 12 }}>
                ✅ {smsResult.message}
                {!smsResult.configured && (
                  <div style={{ marginTop: 6, fontSize: 11, color: "#F59E0B" }}>
                    ⚠️ To enable real SMS: add ADVANTA_API_KEY and ADVANTA_PARTNER_ID to Railway variables.
                  </div>
                )}
              </div>
            )}
            {sent && !smsResult && (
              <div style={{ padding: "10px 14px", borderRadius: 8, background: "#1A7A4A22",
                border: "1px solid #4AE49A44", color: "#22C55E", fontSize: 13, marginBottom: 12, textAlign: "center" }}>
                ✅ WhatsApp opened for {selectedCandidates.length} candidate(s)!
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
              <Btn full onClick={sendSMS} disabled={sending || selectedCandidates.length === 0}>
                {sending ? "Sending..." : `📱 Send SMS (${selectedCandidates.length})`}
              </Btn>
              <Btn full variant="whatsapp" onClick={sendViaWhatsApp} disabled={selectedCandidates.length === 0}>
                💬 WhatsApp ({selectedCandidates.length})
              </Btn>
            </div>
            <div style={{ padding: "10px 12px", borderRadius: 8, background: t.gold + "11",
              border: `1px solid ${t.gold}22`, fontSize: 11, color: t.muted, lineHeight: 1.7 }}>
              📱 <strong style={{ color: t.gold }}>Send SMS</strong> — sends real SMS via Advanta Africa (configure in Railway)<br/>
              💬 <strong style={{ color: "#25D366" }}>WhatsApp</strong> — opens WhatsApp for each candidate (allow pop-ups)
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

// ─── Agent Login ──────────────────────────────────────────────────────────────
const AgentLogin = ({ onLogin, onBack }) => {
  const t = window._gulfTheme || darkTheme;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async () => {
    setLoading(true); setError("");
    try {
      const res = await api.agentLogin(email, password);
      onLogin(res.agent, res.token);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <button onClick={onBack} style={{ background: "none", color: t.muted, fontSize: 13, marginBottom: 20 }}>← Back to site</button>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>🤝</div>
          <h2 className="serif" style={{ fontSize: 28, color: t.gold }}>Agent Portal</h2>
          <p style={{ color: t.muted, fontSize: 13 }}>Royal Prince Agency — Staff Access</p>
        </div>
        <Card>
          <Field label="Email"><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" onKeyDown={e => e.key === "Enter" && login()} /></Field>
          <Field label="Password"><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && login()} /></Field>
          {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{error}</div>}
          <Btn full onClick={login} disabled={loading}>{loading ? "Logging in..." : "Login"}</Btn>
        </Card>
      </div>
    </div>
  );
};

// ─── Agent Dashboard ──────────────────────────────────────────────────────────
const AgentDashboard = ({ user, onLogout }) => {
  const t = window._gulfTheme || darkTheme;
  const [tab, setTab] = useState("submit");
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [lastRef, setLastRef] = useState("");
  const [form, setForm] = useState({ job_id: "", full_name: "", phone: "", email: "", nationality: "", passport_number: "", notes: "" });
  const [files, setFiles] = useState({ cv: null, photo: null, passport_copy: null });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // Change password
  const [cpForm, setCpForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [cpMsg, setCpMsg] = useState("");
  const [cpErr, setCpErr] = useState("");

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    Promise.all([
      api.getJobs({ status: "open" }),
      api.agentMyCandidates(),
    ]).then(([jr, cr]) => {
      setJobs(jr.data || []);
      setCandidates(cr.data || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, [submitted]);

  const submit = async () => {
    if (!form.job_id || !form.full_name || !form.phone) { setError("Job, name and phone are required."); return; }
    setSubmitting(true); setError("");
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (files.cv) fd.append("cv", files.cv);
      if (files.photo) fd.append("photo", files.photo);
      if (files.passport_copy) fd.append("passport_copy", files.passport_copy);
      const res = await api.agentSubmitCandidate(fd);
      setLastRef(res.ref_number);
      setSubmitted(true);
      setForm({ job_id: "", full_name: "", phone: "", email: "", nationality: "", passport_number: "", notes: "" });
      setFiles({ cv: null, photo: null, passport_copy: null });
    } catch (e) { setError(e.message); }
    setSubmitting(false);
  };

  const changePassword = async () => {
    setCpErr(""); setCpMsg("");
    if (!cpForm.current_password || !cpForm.new_password) { setCpErr("All fields required."); return; }
    if (cpForm.new_password !== cpForm.confirm) { setCpErr("Passwords do not match."); return; }
    if (cpForm.new_password.length < 6) { setCpErr("Password must be at least 6 characters."); return; }
    try {
      await api.agentChangePassword({ current_password: cpForm.current_password, new_password: cpForm.new_password });
      setCpMsg("Password changed successfully!");
      setCpForm({ current_password: "", new_password: "", confirm: "" });
    } catch (e) { setCpErr(e.message); }
  };

  const statusColor = { pending: "#38BDF8", reviewing: "#F59E0B", shortlisted: "#22C55E", placed: "#22C55E", rejected: "#EF4444" };

  const tabs = [{ id: "submit", label: "➕ Submit Candidate" }, { id: "candidates", label: "👥 My Candidates" }, { id: "settings", label: "⚙️ Settings" }];

  return (
    <div style={{ minHeight: "100vh", background: t.bg, color: t.text }}>
      <style>{makeStyles(t)}</style>
      {/* Header */}
      <div style={{ background: t.card, borderBottom: `1px solid ${t.border}`, padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "linear-gradient(135deg,#38BDF8,#0284C7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🤝</div>
          <div>
            <div className="serif" style={{ color: t.gold, fontSize: 16, fontWeight: 700 }}>Agent Portal</div>
            <div style={{ fontSize: 12, color: t.muted }}>Welcome, {user.name}</div>
          </div>
        </div>
        <Btn small variant="ghost" onClick={onLogout} style={{ color: t.muted }}>Logout</Btn>
      </div>

      {/* Tabs */}
      <div style={{ background: t.card, borderBottom: `1px solid ${t.border}`, padding: "0 24px", display: "flex", gap: 4 }}>
        {tabs.map(tb => (
          <button key={tb.id} onClick={() => setTab(tb.id)}
            style={{ padding: "12px 16px", background: "none", color: tab === tb.id ? t.gold : t.muted,
              fontSize: 13, fontWeight: tab === tb.id ? 600 : 400,
              borderBottom: tab === tb.id ? `2px solid ${t.gold}` : "2px solid transparent" }}>
            {tb.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 760, margin: "0 auto", padding: "clamp(16px,3vw,28px) clamp(12px,3vw,20px)" }}>

        {/* Submit Candidate */}
        {tab === "submit" && (
          <div className="fadeUp">
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 6, color: t.text }}>Submit a Candidate</h2>
            <p style={{ color: t.muted, fontSize: 13, marginBottom: 24 }}>Fill in the candidate details and attach their documents.</p>

            {submitted && (
              <div style={{ padding: 16, borderRadius: 12, background: "#1A7A4A22", border: "1px solid #4AE49A44",
                marginBottom: 20, textAlign: "center" }} className="fadeUp">
                <div style={{ fontSize: 28, marginBottom: 6 }}>✅</div>
                <div style={{ color: "#22C55E", fontWeight: 700, marginBottom: 4 }}>Candidate Submitted!</div>
                <div style={{ fontSize: 13, color: t.muted }}>Reference: <strong style={{ color: t.gold }}>{lastRef}</strong></div>
                <button onClick={() => setSubmitted(false)} style={{ marginTop: 10, background: "none", color: t.gold, fontSize: 13, textDecoration: "underline" }}>Submit another</button>
              </div>
            )}

            <Card>
              <Field label="Job Position *">
                <select value={form.job_id} onChange={e => set("job_id", e.target.value)}>
                  <option value="">Select a job...</option>
                  {jobs.map(j => <option key={j.id} value={j.id}>{j.title} — {j.country} ({j.company})</option>)}
                </select>
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }} className="grid-1-mobile">
                <Field label="Full Name *"><input value={form.full_name} onChange={e => set("full_name", e.target.value)} placeholder="Candidate full name" /></Field>
                <Field label="Phone *"><input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+254 7XX XXX XXX" /></Field>
                <Field label="Email"><input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="candidate@email.com" /></Field>
                <Field label="Nationality"><input value={form.nationality} onChange={e => set("nationality", e.target.value)} placeholder="e.g. Kenyan" /></Field>
                <Field label="Passport Number"><input value={form.passport_number} onChange={e => set("passport_number", e.target.value)} placeholder="A12345678" /></Field>
              </div>
              <Field label="Notes"><textarea rows={2} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Any additional notes..." /></Field>

              <div style={{ fontSize: 12, color: t.gold, fontWeight: 600, margin: "8px 0 12px", letterSpacing: "0.08em" }}>📎 DOCUMENTS</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 16 }}>
                {[["cv","📄 CV / Resume"],["photo","🖼️ Photo"],["passport_copy","🛂 Passport Copy"]].map(([key, label]) => (
                  <label key={key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                    padding: 12, borderRadius: 10, border: `2px dashed ${files[key] ? t.gold : t.border}`,
                    cursor: "pointer", background: files[key] ? t.gold + "08" : "none", transition: "all 0.2s" }}>
                    <div style={{ fontSize: 20 }}>{files[key] ? "✅" : label.split(" ")[0]}</div>
                    <div style={{ fontSize: 11, color: files[key] ? t.gold : t.muted, textAlign: "center" }}>
                      {files[key] ? files[key].name.slice(0, 18) + "..." : label.split(" ").slice(1).join(" ")}
                    </div>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" style={{ display: "none" }}
                      onChange={e => setFiles(f => ({ ...f, [key]: e.target.files[0] || null }))} />
                  </label>
                ))}
              </div>

              {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 12 }}>{error}</div>}
              <Btn full onClick={submit} disabled={submitting}>{submitting ? "Submitting..." : "Submit Candidate"}</Btn>
            </Card>
          </div>
        )}

        {/* My Candidates */}
        {tab === "candidates" && (
          <div className="fadeUp">
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 20, color: t.text }}>My Submitted Candidates</h2>
            {loading ? <Spinner /> : candidates.length === 0 ? (
              <Card style={{ textAlign: "center", padding: 40 }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
                <p style={{ color: t.muted }}>You haven't submitted any candidates yet.</p>
              </Card>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {candidates.map(c => (
                  <Card key={c.id} style={{ padding: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 600, color: t.text }}>{c.full_name}</div>
                        <div style={{ fontSize: 12, color: t.muted }}>📞 {c.phone} · {c.job_title} — {c.job_country}</div>
                        <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>Ref: <strong style={{ color: t.gold }}>{c.ref_number}</strong> · {new Date(c.applied_at).toLocaleDateString()}</div>
                      </div>
                      <div style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                        background: (statusColor[c.status] || "#888") + "22", color: statusColor[c.status] || "#888" }}>
                        {c.status}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Settings */}
        {tab === "settings" && (
          <div className="fadeUp">
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 20, color: t.text }}>⚙️ Settings</h2>
            <Card>
              <div style={{ fontSize: 13, color: t.gold, fontWeight: 600, marginBottom: 16 }}>CHANGE PASSWORD</div>
              <Field label="Current Password"><input type="password" value={cpForm.current_password} onChange={e => setCpForm(f => ({ ...f, current_password: e.target.value }))} placeholder="••••••••" /></Field>
              <Field label="New Password"><input type="password" value={cpForm.new_password} onChange={e => setCpForm(f => ({ ...f, new_password: e.target.value }))} placeholder="Min 6 characters" /></Field>
              <Field label="Confirm New Password"><input type="password" value={cpForm.confirm} onChange={e => setCpForm(f => ({ ...f, confirm: e.target.value }))} placeholder="Repeat new password" /></Field>
              {cpErr && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{cpErr}</div>}
              {cpMsg && <div style={{ color: "#22C55E", fontSize: 13, marginBottom: 10 }}>{cpMsg}</div>}
              <Btn onClick={changePassword}>Change Password</Btn>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Medical Login ────────────────────────────────────────────────────────────
const MedicalLogin = ({ onLogin, onBack }) => {
  const t = window._gulfTheme || darkTheme;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async () => {
    setLoading(true); setError("");
    try {
      const res = await api.medicalLogin(email, password);
      onLogin(res.account, res.token);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <button onClick={onBack} style={{ background: "none", color: t.muted, fontSize: 13, marginBottom: 20 }}>← Back to site</button>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>🏥</div>
          <h2 className="serif" style={{ fontSize: 28, color: t.gold }}>Inspocare Portal</h2>
          <p style={{ color: t.muted, fontSize: 13 }}>Medical Results Upload</p>
        </div>
        <Card>
          <Field label="Email"><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="inspocare@email.com" onKeyDown={e => e.key === "Enter" && login()} /></Field>
          <Field label="Password"><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && login()} /></Field>
          {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{error}</div>}
          <Btn full onClick={login} disabled={loading}>{loading ? "Logging in..." : "Login"}</Btn>
        </Card>
      </div>
    </div>
  );
};

// ─── Medical Dashboard ────────────────────────────────────────────────────────
const MedicalDashboard = ({ user, onLogout }) => {
  const t = window._gulfTheme || darkTheme;
  const [tab, setTab] = useState("upload");
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadDone, setUploadDone] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ candidate_name: "", passport_number: "", medical_date: "", result: "", doctor_notes: "" });
  const [certFile, setCertFile] = useState(null);
  const [cpForm, setCpForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [cpMsg, setCpMsg] = useState(""); const [cpErr, setCpErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const loadRecords = () => {
    api.medicalMyRecords().then(r => setRecords(r.data || [])).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => { loadRecords(); }, []);

  const upload = async () => {
    if (!form.candidate_name || !form.passport_number || !form.medical_date || !form.result) {
      setError("All required fields must be filled."); return;
    }
    setUploading(true); setError("");
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (certFile) fd.append("certificate", certFile);
      await api.medicalUpload(fd);
      setUploadDone(true);
      setForm({ candidate_name: "", passport_number: "", medical_date: "", result: "", doctor_notes: "" });
      setCertFile(null);
      loadRecords();
    } catch (e) { setError(e.message); }
    setUploading(false);
  };

  const changePassword = async () => {
    setCpErr(""); setCpMsg("");
    if (!cpForm.current_password || !cpForm.new_password) { setCpErr("All fields required."); return; }
    if (cpForm.new_password !== cpForm.confirm) { setCpErr("Passwords do not match."); return; }
    try {
      await api.medicalChangePassword({ current_password: cpForm.current_password, new_password: cpForm.new_password });
      setCpMsg("Password changed successfully!");
      setCpForm({ current_password: "", new_password: "", confirm: "" });
    } catch (e) { setCpErr(e.message); }
  };

  const resultColor = { fit: "#22C55E", unfit: "#EF4444", pending_review: "#38BDF8" };
  const resultLabel = { fit: "✅ Fit", unfit: "❌ Unfit", pending_review: "⏳ Pending Review" };
  const tabs = [{ id: "upload", label: "⬆️ Upload Result" }, { id: "records", label: "📋 My Records" }, { id: "settings", label: "⚙️ Settings" }];

  return (
    <div style={{ minHeight: "100vh", background: t.bg, color: t.text }}>
      <style>{makeStyles(t)}</style>
      <div style={{ background: t.card, borderBottom: `1px solid ${t.border}`, padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "linear-gradient(135deg,#38BDF8,#0EA5E9)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏥</div>
          <div>
            <div className="serif" style={{ color: t.gold, fontSize: 16, fontWeight: 700 }}>Inspocare Portal</div>
            <div style={{ fontSize: 12, color: t.muted }}>Welcome, {user.name}</div>
          </div>
        </div>
        <Btn small variant="ghost" onClick={onLogout} style={{ color: t.muted }}>Logout</Btn>
      </div>

      <div style={{ background: t.card, borderBottom: `1px solid ${t.border}`, padding: "0 24px", display: "flex", gap: 4 }}>
        {tabs.map(tb => (
          <button key={tb.id} onClick={() => setTab(tb.id)}
            style={{ padding: "12px 16px", background: "none", color: tab === tb.id ? t.gold : t.muted,
              fontSize: 13, fontWeight: tab === tb.id ? 600 : 400,
              borderBottom: tab === tb.id ? `2px solid ${t.gold}` : "2px solid transparent" }}>
            {tb.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 700, margin: "0 auto", padding: "clamp(16px,3vw,28px) clamp(12px,3vw,20px)" }}>

        {tab === "upload" && (
          <div className="fadeUp">
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 6, color: t.text }}>Upload Medical Result</h2>
            <p style={{ color: t.muted, fontSize: 13, marginBottom: 24 }}>Fill in the candidate details and attach the medical certificate.</p>

            {uploadDone && (
              <div style={{ padding: 14, borderRadius: 10, background: "#1A7A4A22", border: "1px solid #4AE49A44",
                marginBottom: 20, textAlign: "center" }} className="fadeUp">
                <div style={{ fontSize: 28, marginBottom: 4 }}>✅</div>
                <div style={{ color: "#22C55E", fontWeight: 700 }}>Medical record uploaded successfully!</div>
                <button onClick={() => setUploadDone(false)} style={{ marginTop: 8, background: "none", color: t.gold, fontSize: 13, textDecoration: "underline" }}>Upload another</button>
              </div>
            )}

            <Card>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }} className="grid-1-mobile">
                <Field label="Candidate Full Name *"><input value={form.candidate_name} onChange={e => set("candidate_name", e.target.value)} placeholder="As on passport" /></Field>
                <Field label="Passport Number *"><input value={form.passport_number} onChange={e => set("passport_number", e.target.value.toUpperCase())} placeholder="A12345678" /></Field>
                <Field label="Date of Medical *"><input type="date" value={form.medical_date} onChange={e => set("medical_date", e.target.value)} /></Field>
                <Field label="Result *">
                  <select value={form.result} onChange={e => set("result", e.target.value)}>
                    <option value="">Select result...</option>
                    <option value="fit">✅ Fit</option>
                    <option value="unfit">❌ Unfit</option>
                    <option value="pending_review">⏳ Pending Review</option>
                  </select>
                </Field>
              </div>
              <Field label="Doctor Notes"><textarea rows={3} value={form.doctor_notes} onChange={e => set("doctor_notes", e.target.value)} placeholder="Any relevant medical observations or notes..." /></Field>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: t.gold, fontWeight: 600, marginBottom: 8 }}>📎 MEDICAL CERTIFICATE</div>
                <label style={{ display: "flex", alignItems: "center", gap: 12, padding: 14, borderRadius: 10,
                  border: `2px dashed ${certFile ? t.gold : t.border}`, cursor: "pointer",
                  background: certFile ? t.gold + "08" : "none" }}>
                  <div style={{ fontSize: 28 }}>{certFile ? "✅" : "📄"}</div>
                  <div>
                    <div style={{ fontSize: 13, color: certFile ? t.gold : t.text, fontWeight: 600 }}>
                      {certFile ? certFile.name : "Click to upload certificate"}
                    </div>
                    <div style={{ fontSize: 11, color: t.muted }}>PDF, JPG or PNG — max 10MB</div>
                  </div>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: "none" }}
                    onChange={e => setCertFile(e.target.files[0] || null)} />
                </label>
              </div>

              {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 12 }}>{error}</div>}
              <Btn full onClick={upload} disabled={uploading}>{uploading ? "Uploading..." : "Upload Medical Result"}</Btn>
            </Card>
          </div>
        )}

        {tab === "records" && (
          <div className="fadeUp">
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 20, color: t.text }}>My Uploaded Records</h2>
            {loading ? <Spinner /> : records.length === 0 ? (
              <Card style={{ textAlign: "center", padding: 40 }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
                <p style={{ color: t.muted }}>No records uploaded yet.</p>
              </Card>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {records.map(r => (
                  <Card key={r.id} style={{ padding: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 600, color: t.text }}>{r.candidate_name}</div>
                        <div style={{ fontSize: 12, color: t.muted }}>🛂 {r.passport_number} · 📅 {r.medical_date}</div>
                        {r.doctor_notes && <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>📝 {r.doctor_notes.slice(0, 80)}</div>}
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700,
                          background: (resultColor[r.result] || "#888") + "22", color: resultColor[r.result] || "#888" }}>
                          {resultLabel[r.result] || r.result}
                        </div>
                        <div style={{ fontSize: 11, color: t.muted, marginTop: 4 }}>{new Date(r.created_at).toLocaleDateString()}</div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "settings" && (
          <div className="fadeUp">
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 20, color: t.text }}>⚙️ Settings</h2>
            <Card>
              <div style={{ fontSize: 13, color: t.gold, fontWeight: 600, marginBottom: 16 }}>CHANGE PASSWORD</div>
              <Field label="Current Password"><input type="password" value={cpForm.current_password} onChange={e => setCpForm(f => ({ ...f, current_password: e.target.value }))} placeholder="••••••••" /></Field>
              <Field label="New Password"><input type="password" value={cpForm.new_password} onChange={e => setCpForm(f => ({ ...f, new_password: e.target.value }))} placeholder="Min 6 characters" /></Field>
              <Field label="Confirm New Password"><input type="password" value={cpForm.confirm} onChange={e => setCpForm(f => ({ ...f, confirm: e.target.value }))} placeholder="Repeat new password" /></Field>
              {cpErr && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{cpErr}</div>}
              {cpMsg && <div style={{ color: "#22C55E", fontSize: 13, marginBottom: 10 }}>{cpMsg}</div>}
              <Btn onClick={changePassword}>Change Password</Btn>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};


// ─── Admin: Agents Management ─────────────────────────────────────────────────
const AgentsManagement = () => {
  const t = window._gulfTheme || darkTheme;
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [resetId, setResetId] = useState(null);
  const [resetPw, setResetPw] = useState("");

  const load = () => {
    api.getAgents().then(r => setAgents(r.data || [])).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.name || !form.email || !form.password) { setError("Name, email and password required."); return; }
    setSaving(true); setError("");
    try {
      await api.createAgent(form);
      setForm({ name: "", email: "", phone: "", password: "" });
      setShowForm(false);
      load();
    } catch (e) { setError(e.message); }
    setSaving(false);
  };

  const toggle = async (id, active) => {
    await api.updateAgent(id, { active });
    load();
  };

  const resetPassword = async (id) => {
    if (!resetPw || resetPw.length < 6) { alert("Password must be at least 6 characters."); return; }
    try {
      await api.resetAgentPassword(id, resetPw);
      setResetId(null); setResetPw("");
      alert("Password reset successfully!");
    } catch (e) { alert(e.message); }
  };

  const remove = async (id, name) => {
    if (!window.confirm(`Delete agent ${name}? This cannot be undone.`)) return;
    await api.deleteAgent(id);
    load();
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <h2 className="serif" style={{ fontSize: 26, color: t.text }}>🤝 Agent Accounts</h2>
        <Btn small onClick={() => setShowForm(s => !s)}>+ Create Agent</Btn>
      </div>

      {showForm && (
        <Card style={{ marginBottom: 20, padding: 18 }} className="fadeUp">
          <div style={{ fontSize: 13, color: t.gold, fontWeight: 600, marginBottom: 14 }}>NEW AGENT ACCOUNT</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }} className="grid-1-mobile">
            <Field label="Full Name *"><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Agent full name" /></Field>
            <Field label="Email *"><input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="agent@email.com" /></Field>
            <Field label="Phone"><input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+254 7XX XXX XXX" /></Field>
            <Field label="Password *"><input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" /></Field>
          </div>
          {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{error}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <Btn small onClick={create} disabled={saving}>{saving ? "Creating..." : "Create Account"}</Btn>
            <Btn small variant="outline" onClick={() => { setShowForm(false); setError(""); }}>Cancel</Btn>
          </div>
          <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: t.gold + "11", fontSize: 12, color: t.muted }}>
            💡 Share the email and password with the agent. They can change their password after logging in at <strong style={{ color: t.gold }}>/agent-login</strong>
          </div>
        </Card>
      )}

      {loading ? <Spinner /> : agents.length === 0 ? (
        <Card style={{ textAlign: "center", padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>👥</div>
          <p style={{ color: t.muted }}>No agents created yet. Click "Create Agent" to add one.</p>
        </Card>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {agents.map(a => (
            <Card key={a.id} style={{ padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <CompanyLogo company={a.name} size={40} />
                  <div>
                    <div style={{ fontWeight: 600, color: t.text }}>{a.name}</div>
                    <div style={{ fontSize: 12, color: t.muted }}>📧 {a.email} {a.phone ? `· 📞 ${a.phone}` : ""}</div>
                    <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>
                      {a.candidate_count} candidate(s) submitted · Joined {new Date(a.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
                    background: a.active ? "#1A7A4A22" : "#C0392B22",
                    color: a.active ? "#22C55E" : "#E45A4A" }}>
                    {a.active ? "Active" : "Inactive"}
                  </div>
                  <Btn small variant="outline" onClick={() => toggle(a.id, !a.active)}>
                    {a.active ? "Deactivate" : "Activate"}
                  </Btn>
                  <Btn small variant="outline" onClick={() => { setResetId(a.id); setResetPw(""); }}>Reset PW</Btn>
                  <Btn small variant="outline" onClick={() => remove(a.id, a.name)} style={{ color: "#E45A4A", borderColor: "#E45A4A" }}>Delete</Btn>
                </div>
              </div>
              {resetId === a.id && (
                <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }} className="fadeUp">
                  <input type="password" value={resetPw} onChange={e => setResetPw(e.target.value)}
                    placeholder="New password (min 6 chars)" style={{ flex: 1 }} />
                  <Btn small onClick={() => resetPassword(a.id)}>Set Password</Btn>
                  <Btn small variant="outline" onClick={() => setResetId(null)}>Cancel</Btn>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Admin: Medicals Panel ────────────────────────────────────────────────────
const MedicalsPanel = () => {
  const t = window._gulfTheme || darkTheme;
  const [tab, setTab] = useState("records");
  const [records, setRecords] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accForm, setAccForm] = useState({ name: "", email: "", password: "" });
  const [accError, setAccError] = useState("");
  const [previewMedical, setPreviewMedical] = useState(null);
  const [resetId, setResetId] = useState(null);
  const [resetPw, setResetPw] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getMedicals({ search, result: resultFilter }),
      api.getMedicalAccounts(),
    ]).then(([mr, ar]) => {
      setRecords(mr.data || []);
      setAccounts(ar.data || []);
    }).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => {
  load();
}, [search, resultFilter, load]);

  const createAccount = async () => {
    if (!accForm.name || !accForm.email || !accForm.password) { setAccError("All fields required."); return; }
    try {
      await api.createMedicalAccount(accForm);
      setAccForm({ name: "", email: "", password: "" });
      setShowAccountForm(false);
      load();
    } catch (e) { setAccError(e.message); }
  };

  const resetMedPw = async (id) => {
    if (!resetPw || resetPw.length < 6) { alert("Min 6 characters."); return; }
    try {
      await api.resetMedicalPassword(id, resetPw);
      setResetId(null); setResetPw("");
      alert("Password reset!");
    } catch (e) { alert(e.message); }
  };

  const resultColor = { fit: "#22C55E", unfit: "#EF4444", pending_review: "#38BDF8" };
  const resultLabel = { fit: "✅ Fit", unfit: "❌ Unfit", pending_review: "⏳ Pending" };

  return (
    <div>
      <h2 className="serif" style={{ fontSize: 26, marginBottom: 6, color: t.text }}>🏥 Medical Records</h2>
      <p style={{ color: t.muted, fontSize: 13, marginBottom: 20 }}>Medical results uploaded by Inspocare.</p>

      <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: `1px solid ${t.border}`, paddingBottom: 0 }}>
        {[{ id: "records", label: "📋 Records" }, { id: "accounts", label: "👤 Manage Account" }].map(tb => (
          <button key={tb.id} onClick={() => setTab(tb.id)}
            style={{ padding: "10px 16px", background: "none", color: tab === tb.id ? t.gold : t.muted,
              fontSize: 13, fontWeight: tab === tb.id ? 600 : 400,
              borderBottom: tab === tb.id ? `2px solid ${t.gold}` : "2px solid transparent" }}>
            {tb.label}
          </button>
        ))}
      </div>

      {tab === "records" && (
        <div>
          <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
            <input placeholder="Search name or passport..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
            <select value={resultFilter} onChange={e => setResultFilter(e.target.value)} style={{ width: 160 }}>
              <option value="">All Results</option>
              <option value="fit">✅ Fit</option>
              <option value="unfit">❌ Unfit</option>
              <option value="pending_review">⏳ Pending Review</option>
            </select>
          </div>
          {loading ? <Spinner /> : records.length === 0 ? (
            <Card style={{ textAlign: "center", padding: 40 }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
              <p style={{ color: t.muted }}>No medical records found.</p>
            </Card>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {records.map(r => (
                <Card key={r.id} style={{ padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 600, color: t.text }}>{r.candidate_name}</div>
                      <div style={{ fontSize: 12, color: t.muted }}>🛂 {r.passport_number} · 📅 {r.medical_date} · Uploaded by: {r.uploaded_by_name}</div>
                      {r.doctor_notes && <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>📝 {r.doctor_notes.slice(0, 100)}</div>}
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <div style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700,
                        background: (resultColor[r.result] || "#888") + "22", color: resultColor[r.result] || "#888" }}>
                        {resultLabel[r.result] || r.result}
                      </div>
                      {r.certificate_path && (
                        <>
                          <button onClick={() => setPreviewMedical(r)}
                            style={{ padding: "6px 12px", borderRadius: 8, background: t.gold + "18",
                              color: t.gold, fontSize: 12, fontWeight: 600, border: `1px solid ${t.gold}44` }}>
                            👁️ View
                          </button>
                          <a href={api.getMedicalCertUrl(r.id, true)} target="_blank" rel="noreferrer"
                            style={{ padding: "6px 12px", borderRadius: 8, background: t.border,
                              color: t.muted, fontSize: 12, fontWeight: 600, textDecoration: "none" }}>
                            ⬇️ Download
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "accounts" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ color: t.muted, fontSize: 13 }}>Manage Inspocare login accounts</div>
            <Btn small onClick={() => setShowAccountForm(s => !s)}>+ Create Account</Btn>
          </div>
          {showAccountForm && (
            <Card style={{ marginBottom: 16, padding: 16 }} className="fadeUp">
              <div style={{ fontSize: 13, color: t.gold, fontWeight: 600, marginBottom: 12 }}>NEW MEDICAL ACCOUNT</div>
              <Field label="Name *"><input value={accForm.name} onChange={e => setAccForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Inspocare" /></Field>
              <Field label="Email *"><input type="email" value={accForm.email} onChange={e => setAccForm(f => ({ ...f, email: e.target.value }))} placeholder="inspocare@email.com" /></Field>
              <Field label="Password *"><input type="password" value={accForm.password} onChange={e => setAccForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" /></Field>
              {accError && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{accError}</div>}
              <div style={{ display: "flex", gap: 8 }}>
                <Btn small onClick={createAccount}>Create</Btn>
                <Btn small variant="outline" onClick={() => { setShowAccountForm(false); setAccError(""); }}>Cancel</Btn>
              </div>
            </Card>
          )}
          {accounts.map(a => (
            <Card key={a.id} style={{ padding: 14, marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 600, color: t.text }}>{a.name}</div>
                  <div style={{ fontSize: 12, color: t.muted }}>📧 {a.email} · {a.records_count} records uploaded</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <div style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
                    background: a.active ? "#1A7A4A22" : "#C0392B22", color: a.active ? "#22C55E" : "#E45A4A" }}>
                    {a.active ? "Active" : "Inactive"}
                  </div>
                  <Btn small variant="outline" onClick={() => { api.toggleMedicalAccount(a.id, !a.active).then(load); }}>
                    {a.active ? "Deactivate" : "Activate"}
                  </Btn>
                  <Btn small variant="outline" onClick={() => { setResetId(a.id); setResetPw(""); }}>Reset PW</Btn>
                </div>
              </div>
              {resetId === a.id && (
                <div style={{ marginTop: 10, display: "flex", gap: 8 }} className="fadeUp">
                  <input type="password" value={resetPw} onChange={e => setResetPw(e.target.value)} placeholder="New password" style={{ flex: 1 }} />
                  <Btn small onClick={() => resetMedPw(a.id)}>Set</Btn>
                  <Btn small variant="outline" onClick={() => setResetId(null)}>Cancel</Btn>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Certificate Preview */}
      {previewMedical && (
        <div style={{ position: "fixed", inset: 0, background: "#000000EE", zIndex: 2000,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16 }}
          onClick={() => setPreviewMedical(null)}>
          <div style={{ background: t.card, borderRadius: 16, width: "100%", maxWidth: 860,
            maxHeight: "92vh", display: "flex", flexDirection: "column", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "14px 20px", borderBottom: `1px solid ${t.border}`, flexShrink: 0 }}>
              <div>
                <div style={{ fontWeight: 600, color: t.text }}>{previewMedical.candidate_name}</div>
                <div style={{ fontSize: 12, color: t.muted }}>🛂 {previewMedical.passport_number} · 📅 {previewMedical.medical_date}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <a href={api.getMedicalCertUrl(previewMedical.id, true)} target="_blank" rel="noreferrer"
                  style={{ padding: "7px 14px", borderRadius: 8, background: t.gold, color: "#0A0A0F", fontSize: 12, fontWeight: 700, textDecoration: "none" }}>
                  ⬇️ Download
                </a>
                <button onClick={() => setPreviewMedical(null)} style={{ background: "none", color: t.muted, fontSize: 24 }}>×</button>
              </div>
            </div>
            <div style={{ flex: 1, overflow: "auto", padding: 16, background: "#0A0A0F", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 400 }}>
              <iframe src={api.getMedicalCertUrl(previewMedical.id)} title="Medical Certificate"
                style={{ width: "100%", height: "70vh", border: "none", borderRadius: 8, background: "#fff" }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Admin Login ──────────────────────────────────────────────────────────────
const AdminLogin = ({ onLogin, onBack }) => {
  const t = window._gulfTheme || darkTheme;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async () => {
    setLoading(true); setError("");
    try {
      const res = await api.adminLogin(email, password);
      setToken(res.token);
      onLogin(res.admin);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 400, margin: "100px auto", padding: 20 }}>
      <button onClick={onBack} style={{ background: "none", color: t.muted, fontSize: 13, marginBottom: 20 }}>← Back to site</button>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 40, marginBottom: 10 }}>🔐</div>
        <h2 className="serif" style={{ fontSize: 28, color: t.gold }}>Admin Portal</h2>
        <p style={{ color: t.muted, fontSize: 13 }}>Staff access only</p>
      </div>
      <Card>
        <Field label="Email"><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@gulfjobs.com" onKeyDown={e => e.key === "Enter" && login()} /></Field>
        <Field label="Password"><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && login()} /></Field>
        {error && <div style={{ color: "#E45A4A", fontSize: 13, marginBottom: 10 }}>{error}</div>}
        <Btn full onClick={login} disabled={loading}>{loading ? "Logging in..." : "Login"}</Btn>
      </Card>
    </div>
  );
};

// ─── Admin Panel ──────────────────────────────────────────────────────────────
const AdminPanel = ({ onLogout }) => {
  const t = window._gulfTheme || darkTheme;
  const [tab, setTab] = useState("dashboard");
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showJobModal, setShowJobModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [jobFilter, setJobFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchFilter, setSearchFilter] = useState("");
  const [viewCandidate, setViewCandidate] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [jr, cr, sr] = await Promise.all([
        api.getJobs({ status: "all" }),
        api.getCandidates({ job_id: jobFilter !== "all" ? jobFilter : "", status: statusFilter !== "all" ? statusFilter : "", search: searchFilter }),
        api.getStats(),
      ]);
      setJobs(jr.data || []);
      setCandidates(cr.data || []);
      setStats(sr.data || null);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [jobFilter, statusFilter, searchFilter]);

  useEffect(() => { refresh(); }, [refresh]);

  const exportCSV = () => {
    const headers = ["Name","Email","Phone","Nationality","Job","Country","Status","Applied","Reference"];
    const rows = candidates.map(c => [c.full_name, c.email, c.phone, c.nationality, c.job_title, c.job_country, c.status, new Date(c.applied_at).toLocaleDateString(), c.ref_number]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${v || ""}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "candidates.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: "dashboard", label: "📊 Dashboard" },
    { id: "jobs", label: "💼 Jobs" },
    { id: "candidates", label: "👥 Candidates" },
    { id: "placements", label: "💰 Placements" },
    { id: "bulkemail", label: "📧 Bulk Email" },
    { id: "bulksms", label: "📱 Bulk SMS" },
    { id: "agents", label: "🤝 Agents" },
    { id: "medicals", label: "🏥 Medicals" },
  ];

  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Sidebar */}
      <div style={{ 
        width: sidebarOpen ? 200 : 52, background: t.card, borderRight: `1px solid ${t.border}`,
        padding: sidebarOpen ? 20 : "20px 8px", flexShrink: 0, display: "flex", flexDirection: "column",
        transition: "width 0.25s ease, padding 0.25s ease", overflow: "hidden", position: "relative"
      }} className="hide-mobile hide-tablet">
        
        {/* Toggle arrow */}
        <button onClick={() => setSidebarOpen(o => !o)} style={{
          position: "absolute", top: 16, right: -12, width: 24, height: 24,
          borderRadius: "50%", background: t.gold, border: `2px solid ${t.bg}`,
          color: "#fff", fontSize: 11, display: "flex", alignItems: "center",
          justifyContent: "center", zIndex: 10, cursor: "pointer", flexShrink: 0,
          boxShadow: `0 2px 8px ${t.gold}44` }}>
          {sidebarOpen ? "◀" : "▶"}
        </button>

        {sidebarOpen ? (
          <div className="serif" style={{ fontSize: 16, color: t.gold, marginBottom: 28, whiteSpace: "nowrap" }}>
            Royal Prince Admin
          </div>
        ) : (
          <div style={{ fontSize: 18, marginBottom: 28, textAlign: "center" }}>👑</div>
        )}

        {tabs.map(tb => (
          <button key={tb.id} onClick={() => setTab(tb.id)} style={{
            background: tab === tb.id ? t.gold + "18" : "none",
            color: tab === tb.id ? t.gold : t.muted,
            padding: sidebarOpen ? "10px 12px" : "10px 0",
            borderRadius: 8, fontSize: sidebarOpen ? 13 : 18,
            fontWeight: tab === tb.id ? 600 : 400,
            textAlign: sidebarOpen ? "left" : "center",
            border: tab === tb.id ? `1px solid ${t.gold}33` : "1px solid transparent",
            marginBottom: 4, whiteSpace: "nowrap", overflow: "hidden",
            display: "flex", alignItems: "center", gap: sidebarOpen ? 8 : 0,
            justifyContent: sidebarOpen ? "flex-start" : "center" }}>
            <span>{tb.label.split(" ")[0]}</span>
            {sidebarOpen && <span>{tb.label.split(" ").slice(1).join(" ")}</span>}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button onClick={() => { clearToken(); onLogout(); }} style={{
          background: "none", color: t.muted, padding: sidebarOpen ? "10px 12px" : "10px 0",
          borderRadius: 8, fontSize: sidebarOpen ? 13 : 18, textAlign: sidebarOpen ? "left" : "center",
          display: "flex", alignItems: "center", gap: sidebarOpen ? 8 : 0,
          justifyContent: sidebarOpen ? "flex-start" : "center", border: "none", cursor: "pointer" }}>
          <span>🚪</span>
          {sidebarOpen && <span>Logout</span>}
        </button>
      </div>

      {/* Mobile sidebar drawer */}
      <div className="hide-desktop" style={{ position: "relative" }}>
        {/* Toggle button — always visible */}
        <button onClick={() => setSidebarOpen(o => !o)} style={{
          position: "fixed", top: 12, left: 12, zIndex: 500,
          width: 38, height: 38, borderRadius: 10,
          background: `linear-gradient(135deg,${t.gold},${t.goldDark})`,
          color: "#fff", fontSize: 16, border: "none", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: `0 4px 16px ${t.gold}44` }}>
          {sidebarOpen ? "✕" : "☰"}
        </button>

        {/* Backdrop */}
        {sidebarOpen && (
          <div onClick={() => setSidebarOpen(false)}
            style={{ position: "fixed", inset: 0, background: "#00000088", zIndex: 400 }} />
        )}

        {/* Drawer */}
        <div style={{
          position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 450,
          width: 220, background: t.card, borderRight: `1px solid ${t.border}`,
          padding: "60px 12px 20px", display: "flex", flexDirection: "column", gap: 4,
          transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.25s ease",
          boxShadow: sidebarOpen ? "4px 0 24px #00000044" : "none" }}>
          <div className="serif" style={{ fontSize: 15, color: t.gold, marginBottom: 16, paddingLeft: 8 }}>
            Royal Prince Admin
          </div>
          {tabs.map(tb => (
            <button key={tb.id} onClick={() => { setTab(tb.id); setSidebarOpen(false); }}
              style={{
                background: tab === tb.id ? t.gold + "18" : "none",
                color: tab === tb.id ? t.gold : t.muted,
                padding: "12px 14px", borderRadius: 10, fontSize: 14,
                fontWeight: tab === tb.id ? 600 : 400, textAlign: "left",
                border: tab === tb.id ? `1px solid ${t.gold}33` : "1px solid transparent",
                display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18 }}>{tb.label.split(" ")[0]}</span>
              <span>{tb.label.split(" ").slice(1).join(" ")}</span>
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <button onClick={() => { clearToken(); onLogout(); }}
            style={{ background: "none", color: t.muted, padding: "12px 14px", borderRadius: 10,
              fontSize: 14, textAlign: "left", border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 18 }}>🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, padding: "clamp(14px, 3vw, 28px) clamp(12px, 3vw, 24px)", overflowY: "auto", maxWidth: "100%", paddingBottom: 80, paddingTop: "clamp(60px, 8vw, 28px)" }}>

        {/* Dashboard */}
        {tab === "dashboard" && (
          <div>
            <h2 className="serif" style={{ fontSize: 26, marginBottom: 20, color: t.text }}>Dashboard</h2>
            {loading ? <Spinner /> : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 10, marginBottom: 28 }}>
                  {[
                    { label: "Total Jobs", val: jobs.length, color: t.gold },
                    { label: "Open Jobs", val: jobs.filter(j => j.status === "open").length, color: "#22C55E" },
                    { label: "Total Applicants", val: stats?.total_candidates || 0, color: "#6AB4FF" },
                    { label: "Shortlisted", val: stats?.by_status?.find(s => s.status === "shortlisted")?.count || 0, color: "#22C55E" },
                    { label: "Placed", val: stats?.by_status?.find(s => s.status === "placed")?.count || 0, color: t.gold },
                    { label: "Pending", val: stats?.by_status?.find(s => s.status === "pending")?.count || 0, color: t.muted },
                  ].map(s => (
                    <Card key={s.label} style={{ textAlign: "center", padding: 16 }}>
                      <div className="serif" style={{ fontSize: 30, fontWeight: 700, color: s.color }}>{s.val}</div>
                      <div style={{ fontSize: 10, color: t.muted, marginTop: 4 }}>{s.label.toUpperCase()}</div>
                    </Card>
                  ))}
                </div>
                <h3 className="serif" style={{ fontSize: 20, marginBottom: 14, color: t.text }}>Applications by Job</h3>
                <div style={{ display: "grid", gap: 10 }}>
                  {(stats?.by_job || []).map(j => (
                    <Card key={j.title} style={{ padding: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 500, color: t.text }}>{j.title} — {j.country}</div>
                          <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>{j.applied} / {j.slots} slots filled</div>
                        </div>
                        <div style={{ width: 120, height: 6, background: t.border, borderRadius: 3 }}>
                          <div style={{ height: "100%", borderRadius: 3, background: t.gold, width: `${Math.min(100, (j.applied / j.slots) * 100)}%`, transition: "width 1s" }} />
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Jobs */}
        {tab === "jobs" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <h2 className="serif" style={{ fontSize: 26, color: t.text }}>Manage Jobs</h2>
              <Btn small onClick={() => { setEditingJob(null); setShowJobModal(true); }}>+ Add New Job</Btn>
            </div>
            {loading ? <Spinner /> : (
              <div style={{ display: "grid", gap: 14 }}>
                {jobs.map(job => {
                  const appCount = candidates.filter(c => c.job_id === job.id).length;
                  return (
                    <Card key={job.id}>
                      <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
                        <CompanyLogo company={job.company} size={44} />
                        <div style={{ flex: 1, minWidth: 180 }}>
                          <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                            <Badge color={job.status === "open" ? "green" : "red"}>{job.status}</Badge>
                            <Badge color="gold">{job.country}</Badge>
                          </div>
                          <h3 className="serif" style={{ fontSize: 18, marginBottom: 3, color: t.text }}>{job.title}</h3>
                          <p style={{ fontSize: 13, color: t.muted }}>{job.company} · {job.salary} · {job.commission}</p>
                          <p style={{ fontSize: 12, color: t.muted, marginTop: 4 }}>👥 {job.applied_count || appCount} applicant(s) · Deadline: {job.deadline} · Slots: {job.slots}</p>
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <Btn small variant="outline" onClick={() => { setEditingJob(job); setShowJobModal(true); }}>Edit</Btn>
                          <Btn small variant={job.status === "open" ? "danger" : "success"}
                            onClick={async () => { await api.setJobStatus(job.id, job.status === "open" ? "closed" : "open"); refresh(); }}>
                            {job.status === "open" ? "Close" : "Open"}
                          </Btn>
                          <Btn small variant="danger"
                            onClick={async () => { if (window.confirm("Delete this job?")) { try { await api.deleteJob(job.id); refresh(); } catch (e) { alert(e.message); } } }}>
                            Delete
                          </Btn>
                        </div>
                      </div>
                    </Card>
                  );
                })}
                {jobs.length === 0 && <p style={{ color: t.muted }}>No jobs yet. Create one above.</p>}
              </div>
            )}
          </div>
        )}

        {/* Candidates */}
        {tab === "candidates" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
              <h2 className="serif" style={{ fontSize: 26, color: t.text }}>Candidates</h2>
              <Btn small variant="outline" onClick={exportCSV}>⬇ Export CSV</Btn>
            </div>
            <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
              <input placeholder="Search name, email, ref..." value={searchFilter} onChange={e => setSearchFilter(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
              <select value={jobFilter} onChange={e => setJobFilter(e.target.value)} style={{ width: 200 }}>
                <option value="all">All Jobs</option>
                {jobs.map(j => <option key={j.id} value={j.id}>{j.title} – {j.country}</option>)}
              </select>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 140 }}>
                <option value="all">All Statuses</option>
                {["pending","reviewing","shortlisted","placed","rejected"].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {loading ? <Spinner /> : (
              <div style={{ display: "grid", gap: 10 }}>
                {candidates.map(c => (
                  <Card key={c.id} style={{ padding: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                      <div style={{ flex: 1, minWidth: 160 }}>
                        <div style={{ fontWeight: 600, color: t.text }}>{c.full_name}</div>
                        <div style={{ fontSize: 12, color: t.muted }}>📧 {c.email} · 📞 {c.phone}</div>
                        <div style={{ fontSize: 12, color: t.muted, marginTop: 3 }}>
                          <strong style={{ color: t.text }}>{c.job_title}</strong> · {c.job_country} · {c.ref_number} · {new Date(c.applied_at).toLocaleDateString()}
                          {c.agent_name && <span style={{ marginLeft: 6, padding: "1px 7px", borderRadius: 10, background: t.gold + "22", color: t.gold, fontSize: 10, fontWeight: 600 }}>🤝 {c.agent_name}</span>}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <select value={c.status}
                          onChange={async e => { await api.updateStatus(c.id, e.target.value); refresh(); }}
                          style={{ width: 130, fontSize: 12, padding: "6px 10px" }}>
                          {["pending","reviewing","shortlisted","placed","rejected"].map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <Btn small variant="outline" onClick={() => setViewCandidate(c)}>View</Btn>
                        <a href={`https://wa.me/${c.phone?.replace(/[^0-9]/g,'')}?text=${encodeURIComponent("Hello " + c.full_name + ", this is Royal Prince Agency regarding your application for " + c.job_title + " in " + c.job_country + ". Reference: " + c.ref_number)}`}
                          target="_blank" rel="noreferrer"
                          style={{ padding: "6px 12px", borderRadius: 8, background: "#25D36622",
                            color: "#25D366", fontSize: 12, fontWeight: 600, textDecoration: "none" }}>
                          💬
                        </a>
                      </div>
                    </div>
                  </Card>
                ))}
                {candidates.length === 0 && <p style={{ color: t.muted, fontSize: 14 }}>No candidates match your filters.</p>}
              </div>
            )}
          </div>
        )}

        {/* Placements Tab */}
        {tab === "placements" && (
          <PlacementTracker candidates={candidates} jobs={jobs} />
        )}

        {/* Bulk Email Tab */}
        {tab === "bulkemail" && (
          <BulkEmailPanel candidates={candidates} jobs={jobs} onRefresh={refresh} />
        )}

        {/* Bulk SMS Tab */}
        {tab === "bulksms" && (
          <BulkSMSPanel candidates={candidates} jobs={jobs} />
        )}

        {/* Agents Tab */}
        {tab === "agents" && <AgentsManagement />}

        {/* Medicals Tab */}
        {tab === "medicals" && <MedicalsPanel />}

      </div>

      {/* Job Modal */}
      <Modal open={showJobModal} onClose={() => setShowJobModal(false)} title={editingJob ? "Edit Job" : "Create New Job"}>
        <JobForm initial={editingJob}
          onSave={async (data) => {
            try {
              if (editingJob) await api.updateJob(editingJob.id, data);
              else await api.createJob(data);
              refresh(); setShowJobModal(false);
            } catch (e) { alert(e.message); }
          }}
          onCancel={() => setShowJobModal(false)} />
      </Modal>

      {/* Candidate Modal */}
      <CandidateModal
        candidate={viewCandidate}
        onClose={() => setViewCandidate(null)}
        onStatusChange={async (id, status) => {
          await api.updateStatus(id, status);
          refresh();
          setViewCandidate(v => v ? {...v, status} : v);
        }}
      />
    </div>
  );
};

const JobForm = ({ initial, onSave, onCancel }) => {
  const initialReqs = initial?.requirements?.join("\n") || "";
  const [form, setForm] = useState({
    title: "", country: "", company: "", salary: "", commission: "",
    slots: 10, deadline: "", description: "", status: "open", requirements: initialReqs,
    ...(initial ? { ...initial, requirements: initialReqs } : {}),
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const save = () => onSave({ ...form, slots: parseInt(form.slots) || 10, requirements: form.requirements.split("\n").filter(Boolean) });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }} className="grid-1-mobile">
      <div style={{ gridColumn: "1/-1" }}><Field label="Job Title *"><input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Civil Engineer" /></Field></div>
      <Field label="Company *"><input value={form.company} onChange={e => set("company", e.target.value)} placeholder="Company name" /></Field>
      <Field label="Country *">
        <select value={form.country} onChange={e => set("country", e.target.value)}>
          <option value="">Select...</option>
          {["UAE","Saudi Arabia","Qatar","Kuwait","Bahrain","Oman"].map(c => <option key={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Salary Range"><input value={form.salary} onChange={e => set("salary", e.target.value)} placeholder="e.g. AED 5,000–8,000" /></Field>
      <Field label="Commission"><input value={form.commission} onChange={e => set("commission", e.target.value)} placeholder="e.g. KES 15,000" /></Field>
      <Field label="Slots"><input type="number" value={form.slots} onChange={e => set("slots", e.target.value)} min={1} /></Field>
      <Field label="Deadline"><input type="date" value={form.deadline} onChange={e => set("deadline", e.target.value)} /></Field>
      <div style={{ gridColumn: "1/-1" }}><Field label="Description"><textarea rows={3} value={form.description} onChange={e => set("description", e.target.value)} placeholder="Describe the role..." /></Field></div>
      <div style={{ gridColumn: "1/-1" }}><Field label="Requirements (one per line)"><textarea rows={3} value={form.requirements} onChange={e => set("requirements", e.target.value)} placeholder={"Bachelor's degree\n3+ years experience\nValid passport"} /></Field></div>
      <Field label="Status">
        <select value={form.status} onChange={e => set("status", e.target.value)}>
          <option value="open">Open</option><option value="closed">Closed</option>
        </select>
      </Field>
      <div />
      <div style={{ gridColumn: "1/-1", display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
        <Btn variant="outline" onClick={onCancel}>Cancel</Btn>
        <Btn onClick={save} disabled={!form.title || !form.country || !form.company}>Save Job</Btn>
      </div>
    </div>
  );
};

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("home");
  const [selectedJob, setSelectedJob] = useState(null);
  const [adminAuthed, setAdminAuthed] = useState(false);
  const [, setAdminUser] = useState(null);
  const [candUser, setCandUser] = useState(null);
  const [agentUser, setAgentUser] = useState(null);
  const [medicalUser, setMedicalUser] = useState(null);
  const [darkMode, setDarkMode] = useState(true);
  const [appLoading, setAppLoading] = useState(true);

  const t = darkMode ? darkTheme : lightTheme;
  window._gulfTheme = t;

  useEffect(() => {
    // Check existing admin token
    const token = getToken();
    if (token) {
      api.getMe().then(r => { setAdminAuthed(true); setAdminUser(r.admin); }).catch(() => clearToken());
    }
    // Check candidate session
    const savedCand = sessionStorage.getItem("gulf_cand_user");
    if (savedCand) { try { setCandUser(JSON.parse(savedCand)); } catch {} }
    // Check agent session
    const savedAgent = sessionStorage.getItem("gulf_agent_user");
    if (savedAgent) { try { setAgentUser(JSON.parse(savedAgent)); } catch {} }
    // Check medical session
    const savedMedical = sessionStorage.getItem("gulf_medical_user");
    if (savedMedical) { try { setMedicalUser(JSON.parse(savedMedical)); } catch {} }
    // Dark mode preference
    const saved = localStorage.getItem("gulf_dark_mode");
    if (saved !== null) setDarkMode(saved === "true");
    setTimeout(() => setAppLoading(false), 800);
  }, []);

  useEffect(() => { localStorage.setItem("gulf_dark_mode", darkMode); window._gulfTheme = darkMode ? darkTheme : lightTheme; }, [darkMode]);

  const navigate = (p, job = null) => { setPage(p); setSelectedJob(job); window.scrollTo(0, 0); };

  const candLogin = (user) => {
    setCandUser(user);
    sessionStorage.setItem("gulf_cand_user", JSON.stringify(user));
    navigate("cand-dashboard");
  };
  const candLogout = () => {
    setCandUser(null);
    sessionStorage.removeItem("gulf_cand_user");
    navigate("home");
  };
  const agentLogin = (user, token) => {
    setAgentToken(token);
    setAgentUser(user);
    sessionStorage.setItem("gulf_agent_user", JSON.stringify(user));
    navigate("agent-dashboard");
  };
  const agentLogout = () => {
    clearAgentToken();
    setAgentUser(null);
    sessionStorage.removeItem("gulf_agent_user");
    navigate("home");
  };
  const medicalLogin = (user, token) => {
    setMedicalToken(token);
    setMedicalUser(user);
    sessionStorage.setItem("gulf_medical_user", JSON.stringify(user));
    navigate("medical-dashboard");
  };
  const medicalLogout = () => {
    clearMedicalToken();
    setMedicalUser(null);
    sessionStorage.removeItem("gulf_medical_user");
    navigate("home");
  };

  if (appLoading) return <><style>{makeStyles(t)}</style><LoadingScreen /></>;

  const showNav = !["admin","agent-dashboard","agent-login","medical-dashboard","medical-login"].includes(page);

  return (
    <>
      <style>{makeStyles(t)}</style>
      {showNav && <Nav page={page} onNavigate={navigate} darkMode={darkMode} setDarkMode={setDarkMode} candUser={candUser} onCandLogout={candLogout} />}

      {page === "home" && <LandingPage onNavigate={navigate} />}
      {page === "apply" && <ApplicationForm preselectedJob={selectedJob} onBack={() => navigate("home")} />}
      {page === "track" && <TrackPage onBack={() => navigate("home")} />}
      {page === "resend-ref" && <ResendRefPage onBack={() => navigate("home")} />}
      {page === "cand-login" && <CandidateLogin onLogin={candLogin} onBack={() => navigate("home")} />}
      {page === "cand-dashboard" && candUser && <CandidateDashboard user={candUser} onLogout={candLogout} onNavigate={navigate} />}
      {page === "agent-login" && <AgentLogin onLogin={agentLogin} onBack={() => navigate("home")} />}
      {page === "agent-dashboard" && (agentUser
        ? <AgentDashboard user={agentUser} onLogout={agentLogout} />
        : <AgentLogin onLogin={agentLogin} onBack={() => navigate("home")} />
      )}
      {page === "medical-login" && <MedicalLogin onLogin={medicalLogin} onBack={() => navigate("home")} />}
      {page === "medical-dashboard" && (medicalUser
        ? <MedicalDashboard user={medicalUser} onLogout={medicalLogout} />
        : <MedicalLogin onLogin={medicalLogin} onBack={() => navigate("home")} />
      )}
      {page === "admin" && (
        adminAuthed
          ? <AdminPanel onLogout={() => { setAdminAuthed(false); setAdminUser(null); clearToken(); navigate("home"); }} />
          : <AdminLogin onLogin={(admin) => { setAdminAuthed(true); setAdminUser(admin); }} onBack={() => navigate('home')} />
      )}
    </>
  );
}
