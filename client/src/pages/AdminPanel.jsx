import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const ADMIN_SLUG = 'admin-x7k9m2';
const SESSION_KEY = 'admin_panel_key';

// ─── Axios instance ────────────────────────────────────────────
const adminApi = axios.create({ baseURL: `${API_BASE}/${ADMIN_SLUG}` });

// ─── Toast component ───────────────────────────────────────────
function Toast({ toasts, remove }) {
  return (
    <div style={styles.toastContainer}>
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{ ...styles.toast, ...(t.type === 'error' ? styles.toastError : styles.toastSuccess) }}
          onClick={() => remove(t.id)}
        >
          <span style={styles.toastIcon}>{t.type === 'error' ? '✗' : '✓'}</span>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── Gate Screen ───────────────────────────────────────────────
function GateScreen({ onUnlock }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.get('/users', { headers: { 'x-admin-key': key } });
      sessionStorage.setItem(SESSION_KEY, key);
      onUnlock(key);
    } catch {
      setError('Invalid admin key. Access denied.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.gate}>
      <div style={styles.gateCard}>
        <div style={styles.gateLock}>🔐</div>
        <h1 style={styles.gateTitle}>Admin Access</h1>
        <p style={styles.gateSubtitle}>This area is restricted. Enter the admin key to continue.</p>
        <form onSubmit={handleSubmit} style={styles.gateForm}>
          <input
            id="admin-key-input"
            type="password"
            placeholder="Enter admin secret key"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            style={styles.gateInput}
            autoFocus
          />
          {error && <p style={styles.gateError}>{error}</p>}
          <button
            id="admin-unlock-btn"
            type="submit"
            disabled={loading || !key}
            style={{ ...styles.gateBtn, ...(loading || !key ? styles.gateBtnDisabled : {}) }}
          >
            {loading ? 'Verifying…' : 'Unlock Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Assign Doctor Form ────────────────────────────────────────
function AssignDoctorForm({ adminKey, onSuccess, onError }) {
  const [form, setForm] = useState({ email: '', name: '', specialization: '', consultationFee: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await adminApi.post('/assign-doctor', form, {
        headers: { 'x-admin-key': adminKey },
      });
      onSuccess(data.message);
      setForm({ email: '', name: '', specialization: '', consultationFee: '' });
    } catch (err) {
      onError(err.response?.data?.error || 'Failed to assign doctor role.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.section}>
      <div style={styles.sectionHeader}>
        <span style={styles.sectionIcon}>👨‍⚕️</span>
        <div>
          <h2 style={styles.sectionTitle}>Assign Doctor Role</h2>
          <p style={styles.sectionDesc}>Promote any registered user to a doctor account</p>
        </div>
      </div>
      <form onSubmit={handleSubmit} style={styles.formGrid}>
        <div style={styles.formGroupFull}>
          <label style={styles.label}>Email Address <span style={styles.required}>*</span></label>
          <input
            id="assign-email"
            name="email"
            type="email"
            placeholder="doctor@example.com"
            value={form.email}
            onChange={handleChange}
            required
            style={styles.input}
          />
          <small style={styles.hint}>User must already be registered in the app</small>
        </div>
        <div style={styles.formGroup}>
          <label style={styles.label}>Doctor Name</label>
          <input
            id="assign-name"
            name="name"
            type="text"
            placeholder="Dr. John Smith"
            value={form.name}
            onChange={handleChange}
            style={styles.input}
          />
        </div>
        <div style={styles.formGroup}>
          <label style={styles.label}>Specialization</label>
          <input
            id="assign-specialization"
            name="specialization"
            type="text"
            placeholder="General Physician"
            value={form.specialization}
            onChange={handleChange}
            style={styles.input}
          />
        </div>
        <div style={styles.formGroup}>
          <label style={styles.label}>Consultation Fee (₹)</label>
          <input
            id="assign-fee"
            name="consultationFee"
            type="number"
            placeholder="500"
            value={form.consultationFee}
            onChange={handleChange}
            min="0"
            style={styles.input}
          />
        </div>
        <div style={{ ...styles.formGroup, alignSelf: 'flex-end' }}>
          <button
            id="assign-doctor-btn"
            type="submit"
            disabled={loading}
            style={{ ...styles.primaryBtn, ...(loading ? styles.btnDisabled : {}) }}
          >
            {loading ? '⏳ Assigning…' : '⚡ Assign Doctor Role'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Revoke Doctor Form ────────────────────────────────────────
function RevokeDoctorForm({ adminKey, onSuccess, onError }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Revoke doctor role from ${email}? They will become a patient.`)) return;
    setLoading(true);
    try {
      const { data } = await adminApi.post('/revoke-doctor', { email }, {
        headers: { 'x-admin-key': adminKey },
      });
      onSuccess(data.message);
      setEmail('');
    } catch (err) {
      onError(err.response?.data?.error || 'Failed to revoke doctor role.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ ...styles.section, ...styles.sectionDanger }}>
      <div style={styles.sectionHeader}>
        <span style={styles.sectionIcon}>⚠️</span>
        <div>
          <h2 style={styles.sectionTitle}>Revoke Doctor Role</h2>
          <p style={styles.sectionDesc}>Downgrade a doctor back to patient</p>
        </div>
      </div>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <input
          id="revoke-email"
          type="email"
          placeholder="doctor@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ ...styles.input, flex: '1', minWidth: '240px' }}
        />
        <button
          id="revoke-doctor-btn"
          type="submit"
          disabled={loading}
          style={{ ...styles.dangerBtn, ...(loading ? styles.btnDisabled : {}) }}
        >
          {loading ? '⏳ Revoking…' : '🗑️ Revoke Role'}
        </button>
      </form>
    </div>
  );
}

// ─── Users Table ───────────────────────────────────────────────
function UsersTable({ adminKey, refresh }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get('/users', { headers: { 'x-admin-key': adminKey } });
      setUsers(data.users);
    } catch {
      // silently fail — toast shown by parent
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => { fetchUsers(); }, [fetchUsers, refresh]);

  const filtered = users.filter(
    (u) => u.email.includes(search) || u.role.includes(search)
  );

  return (
    <div style={styles.section}>
      <div style={{ ...styles.sectionHeader, marginBottom: '16px' }}>
        <span style={styles.sectionIcon}>👥</span>
        <div style={{ flex: 1 }}>
          <h2 style={styles.sectionTitle}>All Registered Users</h2>
          <p style={styles.sectionDesc}>{users.length} total users</p>
        </div>
        <button id="refresh-users-btn" onClick={fetchUsers} style={styles.iconBtn} title="Refresh">
          🔄
        </button>
      </div>
      <input
        id="user-search"
        type="text"
        placeholder="Search by email or role…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ ...styles.input, marginBottom: '16px' }}
      />
      {loading ? (
        <div style={styles.tableLoading}>Loading users…</div>
      ) : (
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Email</th>
                <th style={styles.th}>Role</th>
                <th style={styles.th}>Registered</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={3} style={styles.tdEmpty}>No users found</td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u._id} style={styles.tr}>
                    <td style={styles.td}>{u.email}</td>
                    <td style={styles.td}>
                      <span style={{ ...styles.badge, ...(u.role === 'doctor' ? styles.badgeDoctor : styles.badgePatient) }}>
                        {u.role === 'doctor' ? '👨‍⚕️' : '🧑'} {u.role}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {new Date(u.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Main Admin Panel ──────────────────────────────────────────
export default function AdminPanel() {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem(SESSION_KEY) || '');
  const [unlocked, setUnlocked] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [refreshCounter, setRefreshCounter] = useState(0);

  // Auto-unlock if saved key exists
  useEffect(() => {
    if (adminKey) {
      adminApi.get('/users', { headers: { 'x-admin-key': adminKey } })
        .then(() => setUnlocked(true))
        .catch(() => {
          sessionStorage.removeItem(SESSION_KEY);
          setAdminKey('');
        });
    }
  }, []);

  const addToast = (msg, type = 'success') => {
    const id = Date.now();
    setToasts((p) => [...p, { id, msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  const removeToast = (id) => setToasts((p) => p.filter((t) => t.id !== id));

  const handleSuccess = (msg) => {
    addToast(msg, 'success');
    setRefreshCounter((c) => c + 1);
  };

  const handleError = (msg) => addToast(msg, 'error');

  const handleLock = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setAdminKey('');
    setUnlocked(false);
  };

  if (!unlocked) {
    return <GateScreen onUnlock={(k) => { setAdminKey(k); setUnlocked(true); }} />;
  }

  return (
    <div style={styles.root}>
      <Toast toasts={toasts} remove={removeToast} />

      {/* Header */}
      <div style={styles.header}>
        <div>
          <div style={styles.headerBadge}>🛡️ ADMIN PANEL</div>
          <h1 style={styles.headerTitle}>SE Group 3 — Control Panel</h1>
          <p style={styles.headerSubtitle}>Manage user roles and permissions</p>
        </div>
        <button id="admin-lock-btn" onClick={handleLock} style={styles.lockBtn} title="Lock panel">
          🔒 Lock
        </button>
      </div>

      {/* Content */}
      <div style={styles.content}>
        <AssignDoctorForm adminKey={adminKey} onSuccess={handleSuccess} onError={handleError} />
        <RevokeDoctorForm adminKey={adminKey} onSuccess={handleSuccess} onError={handleError} />
        <UsersTable adminKey={adminKey} refresh={refreshCounter} />
      </div>
    </div>
  );
}

// ─── Styles ────────────────────────────────────────────────────
const styles = {
  // Root
  root: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0f1e 0%, #0d1b2e 50%, #0f1a2e 100%)',
    fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
    color: '#e2e8f0',
    paddingBottom: '48px',
  },
  // Header
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: '32px 40px 24px',
    borderBottom: '1px solid rgba(99,102,241,0.2)',
    background: 'rgba(99,102,241,0.05)',
    backdropFilter: 'blur(10px)',
    flexWrap: 'wrap',
    gap: '16px',
  },
  headerBadge: {
    display: 'inline-block',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '2px',
    color: '#818cf8',
    backgroundColor: 'rgba(99,102,241,0.15)',
    border: '1px solid rgba(99,102,241,0.3)',
    borderRadius: '20px',
    padding: '4px 12px',
    marginBottom: '10px',
  },
  headerTitle: {
    margin: '0 0 6px',
    fontSize: '26px',
    fontWeight: '800',
    background: 'linear-gradient(90deg, #e0e7ff, #a5b4fc)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  headerSubtitle: {
    margin: 0,
    fontSize: '14px',
    color: '#64748b',
  },
  lockBtn: {
    padding: '10px 20px',
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.3)',
    borderRadius: '10px',
    color: '#fca5a5',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    transition: 'all 0.2s',
  },
  // Content
  content: {
    maxWidth: '960px',
    margin: '0 auto',
    padding: '32px 24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  // Sections
  section: {
    background: 'rgba(30,41,59,0.7)',
    border: '1px solid rgba(99,102,241,0.15)',
    borderRadius: '16px',
    padding: '28px',
    backdropFilter: 'blur(10px)',
  },
  sectionDanger: {
    border: '1px solid rgba(239,68,68,0.2)',
    background: 'rgba(30,20,20,0.6)',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '16px',
    marginBottom: '24px',
  },
  sectionIcon: {
    fontSize: '28px',
    lineHeight: 1,
    marginTop: '2px',
  },
  sectionTitle: {
    margin: '0 0 4px',
    fontSize: '18px',
    fontWeight: '700',
    color: '#e2e8f0',
  },
  sectionDesc: {
    margin: 0,
    fontSize: '13px',
    color: '#64748b',
  },
  // Form
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '14px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  formGroupFull: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    gridColumn: '1 / -1',
  },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#94a3b8',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
  },
  required: { color: '#f87171' },
  hint: { fontSize: '11px', color: '#475569' },
  input: {
    padding: '10px 14px',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(99,102,241,0.25)',
    borderRadius: '10px',
    color: '#e2e8f0',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.2s',
    width: '100%',
    boxSizing: 'border-box',
  },
  // Buttons
  primaryBtn: {
    padding: '11px 20px',
    background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    boxShadow: '0 4px 15px rgba(99,102,241,0.3)',
    transition: 'all 0.2s',
    width: '100%',
  },
  dangerBtn: {
    padding: '10px 20px',
    background: 'rgba(239,68,68,0.15)',
    border: '1px solid rgba(239,68,68,0.4)',
    borderRadius: '10px',
    color: '#fca5a5',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
    whiteSpace: 'nowrap',
  },
  btnDisabled: { opacity: 0.5, cursor: 'not-allowed' },
  iconBtn: {
    background: 'transparent',
    border: '1px solid rgba(99,102,241,0.2)',
    borderRadius: '8px',
    padding: '6px 10px',
    cursor: 'pointer',
    fontSize: '16px',
    color: '#94a3b8',
  },
  // Table
  tableWrapper: {
    overflowX: 'auto',
    borderRadius: '10px',
    border: '1px solid rgba(99,102,241,0.15)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  th: {
    padding: '10px 16px',
    background: 'rgba(99,102,241,0.1)',
    textAlign: 'left',
    fontWeight: '600',
    color: '#94a3b8',
    fontSize: '11px',
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    borderBottom: '1px solid rgba(99,102,241,0.15)',
  },
  tr: { borderBottom: '1px solid rgba(255,255,255,0.04)' },
  td: { padding: '12px 16px', color: '#cbd5e1' },
  tdEmpty: { padding: '24px', textAlign: 'center', color: '#475569' },
  tableLoading: { textAlign: 'center', padding: '24px', color: '#64748b' },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  },
  badgeDoctor: {
    background: 'rgba(99,102,241,0.15)',
    color: '#a5b4fc',
    border: '1px solid rgba(99,102,241,0.3)',
  },
  badgePatient: {
    background: 'rgba(16,185,129,0.1)',
    color: '#6ee7b7',
    border: '1px solid rgba(16,185,129,0.2)',
  },
  // Gate
  gate: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0a0f1e 0%, #0d1b2e 100%)',
    fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
    padding: '24px',
  },
  gateCard: {
    width: '100%',
    maxWidth: '400px',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(99,102,241,0.25)',
    borderRadius: '20px',
    padding: '48px 36px',
    backdropFilter: 'blur(20px)',
    boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
    textAlign: 'center',
  },
  gateLock: { fontSize: '52px', marginBottom: '16px' },
  gateTitle: {
    margin: '0 0 8px',
    fontSize: '26px',
    fontWeight: '800',
    color: '#e2e8f0',
  },
  gateSubtitle: {
    margin: '0 0 32px',
    fontSize: '13px',
    color: '#64748b',
    lineHeight: 1.6,
  },
  gateForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  gateInput: {
    padding: '13px 16px',
    background: 'rgba(15,23,42,0.9)',
    border: '1px solid rgba(99,102,241,0.3)',
    borderRadius: '12px',
    color: '#e2e8f0',
    fontSize: '15px',
    outline: 'none',
    textAlign: 'center',
    letterSpacing: '2px',
    boxSizing: 'border-box',
    width: '100%',
  },
  gateBtn: {
    padding: '13px',
    background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    border: 'none',
    borderRadius: '12px',
    color: '#fff',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
    transition: 'all 0.2s',
  },
  gateBtnDisabled: { opacity: 0.5, cursor: 'not-allowed' },
  gateError: {
    margin: 0,
    fontSize: '13px',
    color: '#f87171',
    padding: '8px 12px',
    background: 'rgba(239,68,68,0.1)',
    borderRadius: '8px',
    border: '1px solid rgba(239,68,68,0.2)',
  },
  // Toast
  toastContainer: {
    position: 'fixed',
    top: '24px',
    right: '24px',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    maxWidth: '360px',
  },
  toast: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '14px 18px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    backdropFilter: 'blur(10px)',
    boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
    animation: 'slideIn 0.3s ease',
  },
  toastSuccess: {
    background: 'rgba(16,185,129,0.15)',
    border: '1px solid rgba(16,185,129,0.3)',
    color: '#6ee7b7',
  },
  toastError: {
    background: 'rgba(239,68,68,0.15)',
    border: '1px solid rgba(239,68,68,0.3)',
    color: '#fca5a5',
  },
  toastIcon: {
    fontSize: '16px',
    fontWeight: '800',
  },
};
