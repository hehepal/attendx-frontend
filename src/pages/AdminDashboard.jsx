import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import BottomNav from '../components/BottomNav';
import api from '../api/axios';
import { Users, BookOpen, Shield, BarChart3, CheckCircle, XCircle, RefreshCw, UserPlus, Trash2, Wifi } from 'lucide-react';

const RoleBadge = ({ role }) => {
  const map = { admin:'badge-danger', teacher:'badge-warning', student:'badge-info' };
  return <span className={`badge ${map[role]||'badge-gray'}`} style={{ textTransform:'capitalize' }}>{role}</span>;
};

export default function AdminDashboard() {
  const [tab, setTab]             = useState('dashboard');
  const [stats, setStats]         = useState(null);
  const [users, setUsers]         = useState([]);
  const [suspicious, setSuspicious] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [userForm, setUserForm]   = useState({ name:'', email:'', password:'', role:'student', rollNumber:'', department:'' });
  const [formMsg, setFormMsg]     = useState('');

  useEffect(() => { loadStats(); }, []);
  useEffect(() => {
    if (tab==='users') loadUsers();
    if (tab==='suspicious') loadSuspicious();
    if (tab==='dashboard') loadStats();
  }, [tab]);

  const loadStats      = async () => { try { const {data} = await api.get('/admin/stats'); setStats(data); } catch {} };
  const loadUsers      = async (role='') => { setLoading(true); try { const {data} = await api.get(`/admin/users${role?`?role=${role}`:''}`); setUsers(data.users); } catch {} finally{setLoading(false);} };
  const loadSuspicious = async () => { setLoading(true); try { const {data} = await api.get('/admin/suspicious'); setSuspicious(data.records); } catch {} finally{setLoading(false);} };

  const addUser = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/users', userForm); setFormMsg('✅ User created!'); setShowAddUser(false); loadUsers(); }
    catch (err) { setFormMsg(err.response?.data?.message || 'Failed'); }
    setTimeout(() => setFormMsg(''), 3000);
  };

  const deactivateUser = async (id) => {
    if (!confirm('Deactivate this user?')) return;
    try { await api.delete(`/admin/users/${id}`); loadUsers(); } catch {}
  };

  const reviewRecord = async (id, decision) => {
    try { await api.patch(`/attendance/${id}/review`, { decision }); loadSuspicious(); } catch {}
  };

  return (
    <div className="app-layout">
      <Sidebar activeTab={tab} onTabChange={setTab}/>
      <BottomNav activeTab={tab} onTabChange={setTab}/>
      <main className="main-content animate-fade">

        {/* ════ DASHBOARD ════ */}
        {tab==='dashboard' && (
          <>
            <div className="page-header">
              <div className="page-title">Admin Panel</div>
              <div className="page-sub">System-wide overview and management</div>
            </div>

            {stats ? (
              <>
                <div className="stats-grid">
                  {[
                    { n:stats.totalUsers, l:'Total Users',       c:'var(--primary)' },
                    { n:stats.teachers,   l:'Teachers',          c:'var(--warning)' },
                    { n:stats.students,   l:'Students',          c:'var(--info)'    },
                    { n:stats.classes,    l:'Classes',           c:'var(--success)' },
                    { n:stats.sessions,   l:'Total Sessions',    c:'var(--primary)' },
                    { n:stats.suspicious, l:'Pending Reviews',   c:stats.suspicious>0?'var(--danger)':'var(--success)' },
                  ].map(({ n,l,c }) => (
                    <div key={l} className="stat-card">
                      <div className="stat-number" style={{ color:c }}>{n}</div>
                      <div className="stat-label">{l}</div>
                    </div>
                  ))}
                </div>

                <div className="card">
                  <div className="card-header">
                    <div className="card-title">Recent Sessions</div>
                    <button className="btn btn-ghost btn-sm" onClick={loadStats}><RefreshCw size={13}/></button>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Class</th><th>Teacher</th><th>Mode</th><th>Status</th><th>Date</th></tr></thead>
                      <tbody>
                        {(stats.recentSessions||[]).map(s => (
                          <tr key={s._id}>
                            <td><div style={{ fontWeight:600 }}>{s.class?.name||'—'}</div><div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{s.class?.subject}</div></td>
                            <td>{s.teacher?.name||'—'}</td>
                            <td>{s.mode==='simple'?<span className="badge badge-info"><Wifi size={9}/> Simple</span>:<span className="badge badge-purple" style={{ background:'var(--primary-light)', color:'var(--primary)' }}>🔒 Secure</span>}</td>
                            <td>{s.status==='active'?<span className="badge badge-success">● Active</span>:s.status==='ended'?<span className="badge badge-gray">Ended</span>:<span className="badge badge-danger">Expired</span>}</td>
                            <td style={{ fontSize:'0.82rem', color:'var(--text-muted)' }}>{new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : <div className="card"><div className="empty-state">Loading…</div></div>}
          </>
        )}

        {/* ════ USERS ════ */}
        {tab==='users' && (
          <>
            <div className="page-header">
              <div className="page-title"><Users size={22}/> User Management</div>
            </div>
            <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap', alignItems:'center' }}>
              {['','student','teacher','admin'].map(r => (
                <button key={r} className="btn btn-ghost btn-sm" onClick={() => loadUsers(r)} style={{ textTransform:'capitalize' }}>
                  {r||'All'}
                </button>
              ))}
              <button className="btn btn-primary btn-sm" style={{ marginLeft:'auto' }} onClick={() => setShowAddUser(!showAddUser)}>
                <UserPlus size={14}/> Add User
              </button>
            </div>

            {showAddUser && (
              <form onSubmit={addUser} className="card" style={{ marginBottom:16 }}>
                <div className="card-header"><div className="card-title">Add New User</div></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={userForm.name} onChange={e=>setUserForm({...userForm,name:e.target.value})} required/></div>
                  <div className="form-group"><label className="form-label">Email *</label><input className="form-input" type="email" value={userForm.email} onChange={e=>setUserForm({...userForm,email:e.target.value})} required/></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Password *</label><input className="form-input" type="password" value={userForm.password} onChange={e=>setUserForm({...userForm,password:e.target.value})} required/></div>
                  <div className="form-group"><label className="form-label">Role *</label>
                    <select className="form-select" value={userForm.role} onChange={e=>setUserForm({...userForm,role:e.target.value})}>
                      <option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Roll No</label><input className="form-input" value={userForm.rollNumber} onChange={e=>setUserForm({...userForm,rollNumber:e.target.value})}/></div>
                  <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={userForm.department} onChange={e=>setUserForm({...userForm,department:e.target.value})}/></div>
                </div>
                <div style={{ display:'flex', gap:8 }}>
                  <button className="btn btn-primary btn-sm" type="submit">Create</button>
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => setShowAddUser(false)}>Cancel</button>
                </div>
                {formMsg && <p style={{ marginTop:8, fontSize:'0.82rem', color:formMsg.startsWith('✅')?'var(--success)':'var(--danger)' }}>{formMsg}</p>}
              </form>
            )}

            <div className="card">
              {loading ? <div className="empty-state">Loading…</div> : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Roll No</th><th>Dept</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                      {users.map(u => (
                        <tr key={u._id}>
                          <td style={{ fontWeight:600 }}>{u.name}</td>
                          <td style={{ fontSize:'0.82rem', color:'var(--text-muted)' }}>{u.email}</td>
                          <td><RoleBadge role={u.role}/></td>
                          <td>{u.rollNumber||'—'}</td>
                          <td>{u.department||'—'}</td>
                          <td>{u.isActive?<span className="badge badge-success">Active</span>:<span className="badge badge-gray">Inactive</span>}</td>
                          <td>{u.isActive && u.role!=='admin' && <button className="btn btn-danger btn-sm" style={{ padding:'4px 8px' }} onClick={() => deactivateUser(u._id)}><Trash2 size={13}/></button>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ════ SUSPICIOUS ════ */}
        {tab==='suspicious' && (
          <>
            <div className="page-header">
              <div className="page-title"><Shield size={22}/> Suspicious Attempts</div>
              <div className="page-sub">Score 60–79 entries awaiting manual review</div>
            </div>
            <button className="btn btn-ghost btn-sm" style={{ marginBottom:16 }} onClick={loadSuspicious}><RefreshCw size={13}/> Refresh</button>

            {loading ? <div className="card"><div className="empty-state">Loading…</div></div>
              : suspicious.length===0
                ? <div className="card"><div className="empty-state">🎉 No pending reviews. All clear!</div></div>
                : (
                  <div className="card">
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Student</th><th>Class</th><th>Score</th><th>Failed Checks</th><th>Time</th><th>Actions</th></tr></thead>
                        <tbody>
                          {suspicious.map(r => (
                            <tr key={r._id}>
                              <td><div style={{ fontWeight:600 }}>{r.student?.name}</div><div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{r.student?.rollNumber}</div></td>
                              <td><div>{r.class?.name}</div><div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{r.class?.subject}</div></td>
                              <td><span style={{ fontWeight:800, color:'var(--warning)', fontSize:'1rem' }}>{r.confidenceScore}</span><span style={{ color:'var(--text-muted)', fontSize:'0.78rem' }}>/100</span></td>
                              <td style={{ fontSize:'0.75rem', maxWidth:180 }}>
                                {r.scoreBreakdown?.filter(b=>!b.passed).map((b,i) => (
                                  <div key={i} style={{ color:'var(--danger)', marginBottom:2 }}>✗ {b.check}</div>
                                ))}
                              </td>
                              <td style={{ fontSize:'0.78rem', color:'var(--text-muted)' }}>{new Date(r.markedAt).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'})}</td>
                              <td>
                                <div style={{ display:'flex', gap:6 }}>
                                  <button className="btn btn-success btn-sm" style={{ padding:'4px 10px' }} onClick={() => reviewRecord(r._id,'accepted')}><CheckCircle size={13}/> Accept</button>
                                  <button className="btn btn-danger btn-sm"  style={{ padding:'4px 10px' }} onClick={() => reviewRecord(r._id,'rejected')}><XCircle  size={13}/> Reject</button>
                                </div>
                              </td>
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
