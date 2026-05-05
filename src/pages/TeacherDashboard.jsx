import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import BottomNav from '../components/BottomNav';
import QRDisplay from '../components/QRDisplay';
import CSVImport from '../components/CSVImport';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import {
  Plus, Play, Square, Users, BookOpen, BarChart3,
  CheckCircle, XCircle, AlertTriangle, Download,
  RefreshCw, Shield, Wifi, Info, MapPin, Clock
} from 'lucide-react';

/* ─── small helper badges ─────────────────────────────────────────── */
const StatusBadge = ({ status, finalStatus }) => {
  const s = finalStatus || status;
  if (s === 'accepted') return <span className="badge badge-success">✓ Accepted</span>;
  if (s === 'rejected') return <span className="badge badge-danger">✗ Rejected</span>;
  return <span className="badge badge-warning">⚠ Review</span>;
};

const ModeBadge = ({ mode }) =>
  mode === 'simple'
    ? <span className="badge badge-info" style={{ gap: 4 }}><Wifi size={11} /> Simple</span>
    : <span className="badge badge-warning" style={{ gap: 4 }}><Shield size={11} /> Secure</span>;

/* ─── mode selection card ─────────────────────────────────────────── */
function ModeCard({ mode, selected, onSelect }) {
  const isSimple = mode === 'simple';
  const active = selected === mode;
  return (
    <div
      onClick={() => onSelect(mode)}
      style={{
        border: `2px solid ${active ? (isSimple ? 'var(--info)' : 'var(--warning)') : 'var(--border)'}`,
        borderRadius: 12, padding: 18, cursor: 'pointer',
        background: active ? (isSimple ? 'var(--info-light)' : 'var(--warning-light)') : 'var(--bg3)',
        transition: 'all 0.18s',
        position: 'relative'
      }}
    >
      {active && (
        <div style={{
          position: 'absolute', top: 10, right: 10,
          background: isSimple ? 'var(--info)' : 'var(--warning)',
          color: isSimple ? '#fff' : '#000',
          borderRadius: 100, padding: '2px 10px', fontSize: '0.7rem', fontWeight: 700
        }}>SELECTED</div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        {isSimple
          ? <Wifi size={22} color="var(--info)" />
          : <Shield size={22} color="var(--warning)" />
        }
        <span style={{ fontWeight: 700, fontSize: '1rem' }}>
          {isSimple ? 'Simple Mode' : 'Secure Mode'}
        </span>
      </div>

      {isSimple ? (
        <>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10, lineHeight: 1.5 }}>
            Only QR scan is required. No GPS, no camera check, no time window.
            Students can mark attendance from <strong>anywhere</strong> as long as they
            scan the correct QR.
          </p>
          <ul style={{ fontSize: '0.78rem', color: 'var(--text-muted)', paddingLeft: 18, lineHeight: 1.8 }}>
            <li>✅ Instantly accepted on valid scan</li>
            <li>✅ Works for online / remote classes</li>
            <li>✅ No location needed</li>
            <li>⚠ Cannot detect proxy attendance</li>
          </ul>
        </>
      ) : (
        <>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10, lineHeight: 1.5 }}>
            Full multi-layer validation using a <strong>Confidence Score (0–100)</strong>.
            Checks QR validity, time window, GPS (optional), camera presence, and
            replay attacks.
          </p>
          <ul style={{ fontSize: '0.78rem', color: 'var(--text-muted)', paddingLeft: 18, lineHeight: 1.8 }}>
            <li>🔒 Anti-replay token system</li>
            <li>📍 Optional GPS radius check</li>
            <li>📷 Camera availability signal</li>
            <li>⏱ Time-window enforcement</li>
            <li>⚠ Score &lt;60 → auto-rejected</li>
          </ul>
        </>
      )}
    </div>
  );
}

/* ─── main component ──────────────────────────────────────────────── */
export default function TeacherDashboard() {
  const { user } = useAuth();
  const toast    = useToast();
  const [tab, setTab] = useState('dashboard');
  const [classes, setClasses] = useState([]);
  const [sessions, setSessions] = useState({});      // classId → session obj
  const [selected, setSelected] = useState(null);    // selected class
  const [attendance, setAttendance] = useState([]);
  const [absentees, setAbsentees] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: 'info' });
  const pollRef = useRef(null);

  // Create-class form
  const [showClassForm, setShowClassForm] = useState(false);
  const [classForm, setClassForm] = useState({ name: '', subject: '', department: '', semester: '' });

  // Enroll
  const [enrollEmail, setEnrollEmail] = useState('');
  const [enrollMsg, setEnrollMsg] = useState('');

  // Session config
  const [sessionMode, setSessionMode] = useState('secure');
  const [sessionDuration, setSessionDuration] = useState(2);
  const [allowGPS, setAllowGPS] = useState(false);

  // GPS teacher coords
  const [teacherGPS, setTeacherGPS] = useState(null);

  useEffect(() => { loadClasses(); }, []);

  // Try to get teacher location for GPS sessions
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        p => setTeacherGPS({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => {}
      );
    }
  }, []);

  const loadClasses = async () => {
    try {
      const { data } = await api.get('/classes');
      setClasses(data.classes);
      if (data.classes.length > 0 && !selected) setSelected(data.classes[0]);
    } catch (e) { console.error(e); }
  };

  const loadAttendance = async (sessionId) => {
    if (!sessionId) return;
    try {
      const { data } = await api.get(`/attendance/session/${sessionId}`);
      setAttendance(data.records);
      setAbsentees(data.absentees);
      setStats(data.stats);
    } catch {}
  };

  // Auto-poll attendance when a session is live
  useEffect(() => {
    const activeSession = selected && sessions[selected._id];
    if (activeSession?.status === 'active') {
      loadAttendance(activeSession._id);
      pollRef.current = setInterval(() => loadAttendance(activeSession._id), 6000);
    }
    return () => clearInterval(pollRef.current);
  }, [selected, sessions]);

  const flash = (text, type = 'info') => toast(text, type);

  const createClass = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/classes', classForm);
      setShowClassForm(false);
      setClassForm({ name: '', subject: '', department: '', semester: '' });
      await loadClasses();
      flash('✅ Class created successfully!', 'success');
    } catch (err) {
      flash(err.response?.data?.message || 'Failed to create class', 'error');
    } finally { setLoading(false); }
  };

  const startSession = async (classId) => {
    setLoading(true);
    try {
      const payload = {
        classId,
        duration: sessionDuration,
        mode: sessionMode,
        allowGPS: sessionMode === 'secure' && allowGPS,
        centerLat: (sessionMode === 'secure' && allowGPS && teacherGPS) ? teacherGPS.lat : null,
        centerLng: (sessionMode === 'secure' && allowGPS && teacherGPS) ? teacherGPS.lng : null,
        allowedRadius: 80
      };
      const { data } = await api.post('/sessions', payload);
      setSessions(prev => ({ ...prev, [classId]: data.session }));
      setTab('session');
      flash(`✅ Session started in ${sessionMode === 'simple' ? 'Simple' : 'Secure'} mode!`, 'success');
    } catch (err) {
      flash(err.response?.data?.message || 'Failed to start session', 'error');
    } finally { setLoading(false); }
  };

  const endSession = async (sessionId, classId) => {
    if (!confirm('End this attendance session? Students will no longer be able to scan.')) return;
    try {
      await api.post(`/sessions/${sessionId}/end`);
      setSessions(prev => ({ ...prev, [classId]: { ...prev[classId], status: 'ended' } }));
      clearInterval(pollRef.current);
      flash('Session ended.', 'info');
    } catch (err) { flash(err.response?.data?.message || 'Failed', 'error'); }
  };

  const enrollStudent = async (classId) => {
    if (!enrollEmail) return;
    try {
      const { data } = await api.post(`/classes/${classId}/enroll`, { email: enrollEmail });
      setEnrollMsg(`✅ ${data.student.name} enrolled!`);
      setEnrollEmail('');
      await loadClasses();
    } catch (err) { setEnrollMsg(err.response?.data?.message || 'Failed'); }
    setTimeout(() => setEnrollMsg(''), 3000);
  };

  const reviewRecord = async (recordId, decision) => {
    try {
      await api.patch(`/attendance/${recordId}/review`, { decision });
      const activeSession = selected && sessions[selected._id];
      if (activeSession) loadAttendance(activeSession._id);
      flash(`Record ${decision}`, 'success');
    } catch (err) { flash(err.response?.data?.message || 'Error', 'error'); }
  };

  const exportCSV = () => {
    if (!attendance.length && !absentees.length) { flash('No data to export', 'info'); return; }
    const rows = [
      ['Name', 'Roll No', 'Status', 'Score', 'Mode', 'Time'],
      ...attendance.map(r => [
        r.student?.name, r.student?.rollNumber || '',
        r.finalStatus || r.status, r.confidenceScore,
        r.metadata?.mode || '', new Date(r.markedAt).toLocaleTimeString()
      ]),
      ...absentees.map(s => [s.name, s.rollNumber || '', 'Absent', '-', '-', '-'])
    ];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `attendance_${new Date().toLocaleDateString('en-IN').replace(/\//g, '-')}.csv`;
    a.click();
  };

  const activeSession = selected && sessions[selected._id];
  const isSessionActive = activeSession?.status === 'active';

  return (
    <div className="app-layout">
      <Sidebar activeTab={tab} onTabChange={t => { setTab(t); }} />
      <BottomNav activeTab={tab} onTabChange={t => { setTab(t); }} />

      <main className="main-content animate-fade">
        {/* ════ DASHBOARD TAB ════ */}
        {tab === 'dashboard' && (
          <>
            <div className="page-header">
              <div className="page-title">Welcome back, {user.name} 👋</div>
              <div className="page-sub">Manage classes and attendance sessions</div>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-number" style={{ color: 'var(--primary)' }}>{classes.length}</div>
                <div className="stat-label">My Classes</div>
              </div>
              <div className="stat-card">
                <div className="stat-number" style={{ color: 'var(--success)' }}>
                  {Object.values(sessions).filter(s => s.status === 'active').length}
                </div>
                <div className="stat-label">Active Sessions</div>
              </div>
              <div className="stat-card">
                <div className="stat-number" style={{ color: 'var(--warning)' }}>
                  {classes.reduce((a, c) => a + (c.students?.length || 0), 0)}
                </div>
                <div className="stat-label">Total Students</div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title"><BookOpen size={18} /> My Classes</div>
                <button className="btn btn-primary btn-sm" onClick={() => setShowClassForm(!showClassForm)}>
                  <Plus size={15} /> New Class
                </button>
              </div>

              {showClassForm && (
                <form onSubmit={createClass} style={{ background: 'var(--bg3)', padding: 16, borderRadius: 8, marginBottom: 16 }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Class Name *</label>
                      <input className="form-input" placeholder="e.g. Software Engineering" value={classForm.name} onChange={e => setClassForm({ ...classForm, name: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Subject Code *</label>
                      <input className="form-input" placeholder="e.g. SE301" value={classForm.subject} onChange={e => setClassForm({ ...classForm, subject: e.target.value })} required />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <input className="form-input" placeholder="Computer Science" value={classForm.department} onChange={e => setClassForm({ ...classForm, department: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Semester</label>
                      <input className="form-input" placeholder="5th" value={classForm.semester} onChange={e => setClassForm({ ...classForm, semester: e.target.value })} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-primary btn-sm" type="submit" disabled={loading}>Create</button>
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setShowClassForm(false)}>Cancel</button>
                  </div>
                </form>
              )}

              {classes.length === 0
                ? <div className="empty-state">No classes yet. Click "New Class" to get started!</div>
                : (
                  <div className="grid-2">
                    {classes.map(c => (
                      <div key={c._id}
                        style={{ background: 'var(--bg3)', borderRadius: 8, padding: 16, cursor: 'pointer', border: selected?._id === c._id ? '2px solid var(--primary)' : '2px solid transparent', transition: 'border-color 0.15s' }}
                        onClick={() => { setSelected(c); setTab('classes'); }}>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.82rem' }}>{c.subject} {c.semester && `• ${c.semester}`}</div>
                        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Users size={13} color="var(--text-muted)" />
                          <span className="text-muted" style={{ fontSize: '0.8rem' }}>{c.students?.length || 0} students</span>
                          <span style={{ marginLeft: 'auto' }} className="badge badge-gray">{c.code}</span>
                          {sessions[c._id]?.status === 'active' && <span className="badge badge-success" style={{ fontSize: '0.68rem' }}>● Live</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
            </div>
          </>
        )}

        {/* ════ CLASSES TAB ════ */}
        {tab === 'classes' && selected && (
          <>
            <div className="page-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div>
                  <div className="page-title">{selected.name}</div>
                  <div className="page-sub">{selected.subject} • {selected.department} • Code: {selected.code}</div>
                </div>
                {isSessionActive && <span className="badge badge-success">● Session Active</span>}
              </div>
            </div>

            {/* Class selector */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {classes.map(c => (
                <button key={c._id} className={`btn btn-sm ${selected._id === c._id ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => { setSelected(c); setAttendance([]); }}>
                  {c.name}
                </button>
              ))}
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              {/* ── Session control panel ── */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title"><Play size={16} /> Session Control</div>
                </div>

                {isSessionActive ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '10px 14px', background: 'rgba(34,197,94,0.1)', borderRadius: 8, border: '1px solid rgba(34,197,94,0.3)' }}>
                      <span style={{ color: 'var(--success)', fontWeight: 600 }}>● Active Session</span>
                      <ModeBadge mode={activeSession.mode} />
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setTab('session')}>
                        📱 View Live QR
                      </button>
                      <button className="btn btn-danger btn-sm" style={{ flex: 1 }} onClick={() => endSession(activeSession._id, selected._id)}>
                        <Square size={13} /> End Session
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* ── MODE SELECTION ── */}
                    <p className="text-muted" style={{ marginBottom: 12, fontSize: '0.82rem' }}>
                      Choose how attendance is verified for this session:
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                      <ModeCard mode="simple" selected={sessionMode} onSelect={setSessionMode} />
                      <ModeCard mode="secure" selected={sessionMode} onSelect={setSessionMode} />
                    </div>

                    {/* Duration */}
                    <div className="form-group">
                      <label className="form-label"><Clock size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />Duration (minutes)</label>
                      <input className="form-input" type="number" min={5} max={180}
                        value={sessionDuration} onChange={e => setSessionDuration(parseInt(e.target.value))} />
                    </div>

                    {/* GPS toggle — only in secure mode */}
                    {sessionMode === 'secure' && (
                      <div style={{ background: 'var(--bg3)', borderRadius: 8, padding: 12, marginBottom: 14 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.875rem' }}>
                          <input type="checkbox" checked={allowGPS} onChange={e => setAllowGPS(e.target.checked)} style={{ width: 16, height: 16 }} />
                          <MapPin size={15} color="var(--info)" />
                          Enable GPS Location Check
                        </label>
                        {allowGPS && (
                          <div style={{ marginTop: 8, fontSize: '0.78rem', color: teacherGPS ? 'var(--success)' : 'var(--warning)' }}>
                            {teacherGPS
                              ? `📍 Your location captured: ${teacherGPS.lat.toFixed(4)}, ${teacherGPS.lng.toFixed(4)}`
                              : '⚠ GPS not available — allow location permission in browser'}
                          </div>
                        )}
                      </div>
                    )}

                    <button className="btn btn-success btn-full" onClick={() => startSession(selected._id)} disabled={loading}>
                      <Play size={15} /> Start Session
                      {sessionMode === 'simple' ? ' (Simple)' : ' (Secure)'}
                    </button>
                  </>
                )}
              </div>

              {/* ── Enroll students ── */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title"><Plus size={16} /> Enroll Student</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Student Email</label>
                  <input className="form-input" placeholder="student@email.com"
                    value={enrollEmail} onChange={e => setEnrollEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && enrollStudent(selected._id)} />
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => enrollStudent(selected._id)}>Enroll</button>
                {enrollMsg && <p style={{ marginTop: 8, fontSize: '0.8rem', color: enrollMsg.startsWith('✅') ? 'var(--success)' : 'var(--danger)' }}>{enrollMsg}</p>}

                {/* CSV bulk import */}
                <hr className="divider" />
                <CSVImport classId={selected._id} onSuccess={loadClasses} />
              </div>
            </div>

            {/* Students table */}
            <div className="card">
              <div className="card-header">
                <div className="card-title"><Users size={16} /> Enrolled Students ({selected.students?.length || 0})</div>
              </div>
              {!selected.students?.length
                ? <div className="empty-state">No students enrolled yet.</div>
                : (
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Roll No</th></tr></thead>
                      <tbody>
                        {selected.students.map((s, i) => (
                          <tr key={s._id}>
                            <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                            <td style={{ fontWeight: 500 }}>{s.name}</td>
                            <td>{s.email}</td>
                            <td>{s.rollNumber || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              }
            </div>
          </>
        )}

        {/* ════ SESSION / LIVE QR TAB ════ */}
        {tab === 'session' && (
          <>
            <div className="page-header">
              <div className="page-title">Live Session</div>
              <div className="page-sub">Show the QR code to students in class</div>
            </div>

            {!selected || !isSessionActive ? (
              <div className="card">
                <div className="empty-state">
                  <p>No active session.</p>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => setTab('classes')}>
                    Go to Classes → Start Session
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid-2" style={{ alignItems: 'start' }}>

                {/* QR Panel */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">📱 QR Code</div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <ModeBadge mode={activeSession.mode} />
                      <span className="badge badge-success">● Live</span>
                    </div>
                  </div>

                  {/* Mode info banner */}
                  <div style={{
                    padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: '0.8rem',
                    background: activeSession.mode === 'simple' ? 'var(--info-light)' : 'var(--warning-light)',
                    border: `1px solid ${activeSession.mode === 'simple' ? '#93c5fd' : '#fcd34d'}`,
                    color: activeSession.mode === 'simple' ? 'var(--info)' : 'var(--warning)'
                  }}>
                    {activeSession.mode === 'simple'
                      ? '📡 Simple Mode: Any student who scans is instantly marked Present'
                      : '🔒 Secure Mode: Confidence score calculated for each scan'}
                  </div>

                  <QRDisplay
                    sessionId={activeSession._id}
                    onExpire={() => setSessions(prev => ({ ...prev, [selected._id]: { ...prev[selected._id], status: 'expired' } }))}
                  />

                  <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                    <button className="btn btn-danger btn-sm" onClick={() => endSession(activeSession._id, selected._id)}>
                      <Square size={13} /> End Session
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={exportCSV}>
                      <Download size={13} /> Export CSV
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ marginLeft: 'auto', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                      onClick={() => window.open(`/projector/${activeSession._id}`, '_blank')}
                      title="Open fullscreen QR for projector display"
                    >
                      🖥 Projector Mode
                    </button>
                  </div>
                </div>

                {/* Live attendance list */}
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">📋 Live Attendance — {selected.name}</div>
                    <button className="btn btn-ghost btn-sm" onClick={() => loadAttendance(activeSession._id)}>
                      <RefreshCw size={13} />
                    </button>
                  </div>

                  {stats && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                      <span className="badge badge-success">✓ {stats.accepted} Accepted</span>
                      {activeSession.mode === 'secure' && <span className="badge badge-warning">⚠ {stats.review} Review</span>}
                      <span className="badge badge-danger">✗ {stats.rejected} Rejected</span>
                      <span className="badge badge-gray">⬜ {stats.absent} Absent</span>
                    </div>
                  )}

                  <div style={{ maxHeight: 360, overflowY: 'auto' }}>
                    {attendance.length === 0
                      ? <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>Waiting for students to scan…</div>
                      : attendance.map(r => (
                        <div key={r._id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.student?.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {r.student?.rollNumber}
                              {activeSession.mode === 'secure' && ` • Score: ${r.confidenceScore}/100`}
                            </div>
                          </div>
                          <StatusBadge status={r.status} finalStatus={r.finalStatus} />
                          {/* Review buttons — only in secure mode */}
                          {activeSession.mode === 'secure' && r.status === 'review' && !r.isReviewed && (
                            <div style={{ display: 'flex', gap: 4 }}>
                              <button title="Accept" className="btn btn-success btn-sm" style={{ padding: '4px 8px' }} onClick={() => reviewRecord(r._id, 'accepted')}>✓</button>
                              <button title="Reject"  className="btn btn-danger btn-sm"  style={{ padding: '4px 8px' }} onClick={() => reviewRecord(r._id, 'rejected')}>✗</button>
                            </div>
                          )}
                        </div>
                      ))
                    }
                  </div>

                  {/* Absentees */}
                  {absentees.length > 0 && (
                    <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Not yet scanned ({absentees.length})
                      </div>
                      {absentees.map(s => (
                        <div key={s._id} style={{ fontSize: '0.82rem', padding: '4px 0', color: 'var(--text-muted)' }}>
                          {s.name} {s.rollNumber && `(${s.rollNumber})`}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* ════ REPORTS TAB ════ */}
        {tab === 'reports' && (
          <>
            <div className="page-header">
              <div className="page-title"><BarChart3 size={22} /> Attendance Reports</div>
            </div>

            {/* Class selector */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
              {classes.map(c => (
                <button key={c._id} className={`btn btn-sm ${selected?._id === c._id ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setSelected(c)}>
                  {c.name}
                </button>
              ))}
            </div>

            {selected && <ClassReport classId={selected._id} className={selected.name} />}
          </>
        )}
      </main>
    </div>
  );
}

/* ─── Class-level attendance report sub-component ─────────────────── */
function ClassReport({ classId, className }) {
  const [report, setReport] = useState(null);

  useEffect(() => {
    setReport(null);
    api.get(`/attendance/class/${classId}`)
      .then(({ data }) => setReport(data))
      .catch(console.error);
  }, [classId]);

  if (!report) return <div className="card"><div className="empty-state">Loading report…</div></div>;

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">📊 {className} — Student Summary</div>
        <span className="text-muted" style={{ fontSize: '0.82rem' }}>{report.totalSessions} sessions total</span>
      </div>
      {report.studentStats.length === 0
        ? <div className="empty-state">No students enrolled.</div>
        : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Student</th><th>Roll No</th><th>Attended</th><th>Total</th><th>Percentage</th><th>Status</th></tr>
              </thead>
              <tbody>
                {report.studentStats.map(s => (
                  <tr key={s.student._id}>
                    <td style={{ fontWeight: 500 }}>{s.student.name}</td>
                    <td>{s.student.rollNumber || '—'}</td>
                    <td>{s.sessionsAttended}</td>
                    <td>{s.totalSessions}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ minWidth: 38, fontWeight: 600, color: s.percentage < 75 ? 'var(--danger)' : s.percentage < 90 ? 'var(--warning)' : 'var(--success)' }}>
                          {s.percentage}%
                        </span>
                        <div className="progress-bar-bg" style={{ flex: 1, minWidth: 60 }}>
                          <div className="progress-bar" style={{ width: `${s.percentage}%`, background: s.percentage < 75 ? 'var(--danger)' : s.percentage < 90 ? 'var(--warning)' : 'var(--success)' }} />
                        </div>
                      </div>
                    </td>
                    <td>{s.atRisk ? <span className="badge badge-danger">⚠ At Risk</span> : <span className="badge badge-success">Good</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    </div>
  );
}
