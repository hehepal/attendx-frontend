import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import BottomNav from '../components/BottomNav';
import LowAttendanceAlert from '../components/LowAttendanceAlert';
import api from '../api/axios';
import {
  ScanLine, BarChart3, Shield, Wifi,
  CheckCircle, XCircle, AlertTriangle,
  BookMarked, TrendingUp, Calendar, Award
} from 'lucide-react';

const StatusBadge = ({ status, finalStatus }) => {
  const s = finalStatus || status;
  if (s === 'accepted') return <span className="badge badge-success">✓ Present</span>;
  if (s === 'rejected') return <span className="badge badge-danger">✗ Rejected</span>;
  return <span className="badge badge-warning">⚠ Review</span>;
};

const ModeBadge = ({ mode }) =>
  mode === 'simple'
    ? <span className="badge badge-info"><Wifi size={9}/> Simple</span>
    : <span className="badge badge-purple"><Shield size={9}/> Secure</span>;

/* ── circular percentage ring ── */
function AttendanceRing({ pct }) {
  const r   = 38;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = pct < 75 ? 'var(--danger)' : pct < 90 ? 'var(--warning)' : 'var(--success)';
  return (
    <svg width="96" height="96" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r={r} fill="none" stroke="var(--border)" strokeWidth="8"/>
      <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform="rotate(-90 48 48)" style={{ transition: 'stroke-dasharray 0.6s ease' }}/>
      <text x="48" y="48" textAnchor="middle" dominantBaseline="central"
        style={{ fill: color, fontSize: 16, fontWeight: 800, fontFamily: 'Inter, sans-serif' }}>
        {pct}%
      </text>
    </svg>
  );
}

export default function StudentDashboard() {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const [tab, setTab]           = useState('dashboard');
  const [records, setRecords]   = useState([]);
  const [summary, setSummary]   = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/attendance/student/me');
      setRecords(data.records);
      setSummary(data.summary);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  /* ── aggregate stats from corrected summary ── */
  const totalSessions = summary.reduce((a, s) => a + s.total,   0);
  const totalPresent  = summary.reduce((a, s) => a + s.present, 0);
  const totalAbsent   = summary.reduce((a, s) => a + s.absent,  0);
  const overallPct    = totalSessions > 0 ? Math.round((totalPresent / totalSessions) * 100) : 0;
  const atRiskCount   = summary.filter(s => s.atRisk).length;

  return (
    <div className="app-layout">
      <Sidebar activeTab={tab} onTabChange={setTab} />
      <BottomNav activeTab={tab} onTabChange={setTab} />

      <main className="main-content animate-fade">

        {/* ════ DASHBOARD ════ */}
        {tab === 'dashboard' && (
          <>
            {/* Greeting */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:16, marginBottom:24 }}>
              <div>
                <div className="page-title">Hello, {user.name} 👋</div>
                <div className="page-sub">
                  {user.rollNumber && <><strong>{user.rollNumber}</strong> · </>}
                  {user.department || 'Student Dashboard'}
                </div>
              </div>
              <button className="btn btn-primary btn-lg" onClick={() => navigate('/student/scan')}>
                <ScanLine size={18}/> Scan QR Code
              </button>
            </div>

            {/* Low attendance alert */}
            <LowAttendanceAlert summary={summary}/>

            {/* ── Stats row ── */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-number" style={{ color:'var(--primary)' }}>{summary.length}</div>
                <div className="stat-label">Enrolled Subjects</div>
              </div>
              <div className="stat-card">
                <div className="stat-number" style={{ color: overallPct>=75?'var(--success)':'var(--danger)' }}>
                  {overallPct}%
                </div>
                <div className="stat-label">Overall Attendance</div>
              </div>
              <div className="stat-card">
                <div className="stat-number" style={{ color:'var(--success)' }}>{totalPresent}</div>
                <div className="stat-label">Classes Present</div>
              </div>
              <div className="stat-card">
                <div className="stat-number" style={{ color: totalAbsent>0?'var(--danger)':'var(--text-muted)' }}>
                  {totalAbsent}
                </div>
                <div className="stat-label">Classes Absent</div>
              </div>
              <div className="stat-card">
                <div className="stat-number" style={{ color: atRiskCount>0?'var(--danger)':'var(--success)' }}>
                  {atRiskCount}
                </div>
                <div className="stat-label">At-Risk Subjects</div>
              </div>
            </div>

            {/* ── Subject cards ── */}
            <div className="section-title">Attendance by Subject</div>

            {loading
              ? <div className="card"><div className="empty-state">Loading…</div></div>
              : summary.length === 0
                ? (
                  <div className="card" style={{ textAlign:'center', padding:48 }}>
                    <BookMarked size={40} color="var(--text-light)" style={{ marginBottom:16 }}/>
                    <div style={{ fontWeight:600, marginBottom:8 }}>No subjects yet</div>
                    <div className="text-muted" style={{ marginBottom:20 }}>Join a class using your class code to get started.</div>
                    <button className="btn btn-primary btn-sm" onClick={() => navigate('/student/enroll')}>
                      <BookMarked size={14}/> Join a Class
                    </button>
                  </div>
                )
                : (
                  <div className="grid-2">
                    {summary.map(s => (
                      <div key={s.class._id} className="card animate-fade" style={{ marginBottom:0, display:'flex', alignItems:'center', gap:20 }}>

                        {/* Circular ring */}
                        <div style={{ flexShrink:0 }}>
                          <AttendanceRing pct={s.percentage}/>
                        </div>

                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontWeight:700, fontSize:'0.95rem', marginBottom:2, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                            {s.class.name}
                          </div>
                          <div style={{ fontSize:'0.78rem', color:'var(--text-muted)', marginBottom:10 }}>
                            {s.class.subject} · {s.class.code}
                          </div>

                          {/* Present / Absent pills */}
                          <div style={{ display:'flex', gap:8, marginBottom:10, flexWrap:'wrap' }}>
                            <span style={{ fontSize:'0.75rem', background:'var(--success-light)', color:'var(--success)', borderRadius:100, padding:'2px 10px', fontWeight:600 }}>
                              ✓ {s.present} present
                            </span>
                            <span style={{ fontSize:'0.75rem', background:'var(--danger-light)', color:'var(--danger)', borderRadius:100, padding:'2px 10px', fontWeight:600 }}>
                              ✗ {s.absent} absent
                            </span>
                            <span style={{ fontSize:'0.75rem', background:'var(--bg3)', color:'var(--text-muted)', borderRadius:100, padding:'2px 10px', fontWeight:600, border:'1px solid var(--border)' }}>
                              {s.total} total
                            </span>
                          </div>

                          {/* Progress bar */}
                          <div className="progress-bar-bg">
                            <div className="progress-bar" style={{
                              width:`${s.percentage}%`,
                              background: s.percentage<75?'var(--danger)':s.percentage<90?'var(--warning)':'var(--success)'
                            }}/>
                          </div>
                          <div style={{ marginTop:5, fontSize:'0.72rem', display:'flex', justifyContent:'space-between', color:'var(--text-muted)' }}>
                            <span>{s.percentage}% attended</span>
                            {s.atRisk
                              ? <span style={{ color:'var(--danger)', fontWeight:700 }}>⚠ Below 75%</span>
                              : <span style={{ color:'var(--success)', fontWeight:600 }}>✓ Good Standing</span>
                            }
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
            }

            {/* Bottom quick actions */}
            <div className="grid-2" style={{ marginTop:8 }}>
              <div className="card" style={{ marginBottom:0, display:'flex', alignItems:'center', gap:16 }}>
                <div style={{ width:44, height:44, borderRadius:12, background:'var(--primary-light)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <BookMarked size={20} color="var(--primary)"/>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:2 }}>Join a Class</div>
                  <div className="text-muted">Have a class code? Enroll yourself.</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/student/enroll')}>→</button>
              </div>
              <div className="card" style={{ marginBottom:0, display:'flex', alignItems:'center', gap:16 }}>
                <div style={{ width:44, height:44, borderRadius:12, background:'var(--info-light)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <BarChart3 size={20} color="var(--info)"/>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:2 }}>Full History</div>
                  <div className="text-muted">See all your session records.</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setTab('history')}>→</button>
              </div>
            </div>
          </>
        )}

        {/* ════ HISTORY TAB ════ */}
        {tab === 'history' && (
          <>
            <div className="page-header">
              <div className="page-title">Attendance History</div>
              <div className="page-sub">Every session — including absences — is shown here</div>
            </div>

            <button className="btn btn-ghost btn-sm" style={{ marginBottom:16 }} onClick={loadData}>
              ↻ Refresh
            </button>

            {loading
              ? <div className="card"><div className="empty-state">Loading…</div></div>
              : records.length === 0
                ? <div className="card"><div className="empty-state">No scan records yet. Start by scanning a QR code.</div></div>
                : (
                  <div className="card">
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Class</th>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Mode</th>
                            <th>Score</th>
                            <th>Result</th>
                          </tr>
                        </thead>
                        <tbody>
                          {records.map(r => (
                            <tr key={r._id}>
                              <td>
                                <div style={{ fontWeight:600 }}>{r.class?.name || '—'}</div>
                                <div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{r.class?.subject}</div>
                              </td>
                              <td style={{ fontSize:'0.85rem' }}>
                                {new Date(r.markedAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })}
                              </td>
                              <td style={{ fontSize:'0.85rem', color:'var(--text-muted)' }}>
                                {new Date(r.markedAt).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' })}
                              </td>
                              <td><ModeBadge mode={r.session?.mode || 'secure'}/></td>
                              <td>
                                {r.session?.mode === 'secure'
                                  ? <span style={{ fontWeight:700, color: r.confidenceScore>=80?'var(--success)':r.confidenceScore>=60?'var(--warning)':'var(--danger)' }}>
                                      {r.confidenceScore}/100
                                    </span>
                                  : <span style={{ color:'var(--text-muted)' }}>—</span>
                                }
                              </td>
                              <td><StatusBadge status={r.status} finalStatus={r.finalStatus}/></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
            }
          </>
        )}
      </main>
    </div>
  );
}
