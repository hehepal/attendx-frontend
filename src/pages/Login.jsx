import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { QrCode, Eye, EyeOff, Zap, LogIn, UserPlus } from 'lucide-react';
import api from '../api/axios';

export default function Login() {
  const { login }  = useAuth();
  const navigate   = useNavigate();

  const [tab,     setTab]     = useState('login');
  const [form,    setForm]    = useState({ name:'', email:'', password:'', role:'student', rollNumber:'', department:'' });
  const [showPw,  setShowPw]  = useState(false);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState('');

  const roleMap = { teacher:'/teacher', student:'/student', admin:'/admin' };
  const handle  = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (tab === 'login') {
        const user = await login(form.email, form.password);
        navigate(roleMap[user.role] || '/');
      } else {
        const { data } = await api.post('/auth/register', form);
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        navigate(roleMap[data.user.role] || '/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally { setLoading(false); }
  };

  const seedDemo = async () => {
    setSeeding(true); setSeedMsg('');
    try {
      await api.post('/auth/seed');
      setSeedMsg('✅ Demo accounts ready! Use teacher@demo.com / teacher123  or  student1@demo.com / student123');
    } catch (err) {
      setSeedMsg(err.response?.data?.message || 'Seed failed');
    } finally { setSeeding(false); }
  };

  return (
    <div className="login-page">
      <div style={{ width:'100%', maxWidth:460 }}>

        {/* Brand header above card */}
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:56, height:56, background:'var(--primary)', borderRadius:16, marginBottom:14, boxShadow:'0 8px 24px rgba(99,102,241,0.35)' }}>
            <QrCode size={28} color="#fff"/>
          </div>
          <h1 style={{ fontSize:'1.75rem', fontWeight:800, color:'var(--text)', letterSpacing:'-0.04em', marginBottom:4 }}>
            AttendX
          </h1>
          <p style={{ color:'var(--text-muted)', fontSize:'0.9rem' }}>
            Smart QR-Based Attendance System
          </p>
        </div>

        <div className="login-card animate-fade">

          {/* Tab switcher */}
          <div style={{ display:'flex', background:'var(--bg3)', borderRadius:10, padding:4, marginBottom:24, border:'1px solid var(--border)' }}>
            {[['login','Sign In'],['register','Register']].map(([key, label]) => (
              <button key={key} type="button"
                onClick={() => { setTab(key); setError(''); }}
                style={{
                  flex:1, padding:'8px 0', borderRadius:8, border:'none', cursor:'pointer',
                  fontWeight:600, fontSize:'0.875rem', fontFamily:'Inter,sans-serif',
                  background: tab===key ? 'var(--bg2)' : 'transparent',
                  color: tab===key ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: tab===key ? 'var(--shadow-sm)' : 'none',
                  transition:'all 0.15s'
                }}>
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="alert alert-error">
              <XIcon/> {error}
            </div>
          )}

          <form onSubmit={submit}>
            {tab === 'register' && (
              <>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" name="name" value={form.name} onChange={handle} required placeholder="Your full name"/>
                </div>
                <div className="form-group">
                  <label className="form-label">I am a</label>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                    {[['student','🎓 Student'],['teacher','👨‍🏫 Teacher']].map(([val, label]) => (
                      <button key={val} type="button"
                        onClick={() => setForm({...form, role:val})}
                        style={{
                          padding:'10px', borderRadius:10, border:`2px solid ${form.role===val?'var(--primary)':'var(--border)'}`,
                          background: form.role===val ? 'var(--primary-light)' : 'var(--bg2)',
                          color: form.role===val ? 'var(--primary)' : 'var(--text-muted)',
                          fontWeight:600, fontSize:'0.875rem', cursor:'pointer',
                          fontFamily:'Inter,sans-serif', transition:'all 0.15s'
                        }}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {form.role === 'student' && (
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Roll Number</label>
                      <input className="form-input" name="rollNumber" value={form.rollNumber} onChange={handle} placeholder="CS2101"/>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <input className="form-input" name="department" value={form.department} onChange={handle} placeholder="CSE"/>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" type="email" name="email" value={form.email} onChange={handle} required placeholder="you@example.com"/>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position:'relative' }}>
                <input className="form-input" type={showPw?'text':'password'} name="password" value={form.password} onChange={handle} required placeholder="Min. 6 characters" style={{ paddingRight:44 }}/>
                <button type="button" onClick={() => setShowPw(!showPw)}
                  style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', padding:2 }}>
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading} style={{ marginTop:4 }}>
              {tab==='login' ? <LogIn size={17}/> : <UserPlus size={17}/>}
              {loading ? 'Please wait…' : tab==='login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Demo seed */}
          <div style={{ marginTop:24, paddingTop:20, borderTop:'1px solid var(--border)', textAlign:'center' }}>
            <p className="text-muted" style={{ marginBottom:12 }}>First time? Create demo accounts instantly</p>
            <button className="btn btn-ghost btn-sm" onClick={seedDemo} disabled={seeding}>
              <Zap size={14}/> {seeding ? 'Creating…' : 'Seed Demo Data'}
            </button>
            {seedMsg && (
              <div style={{ marginTop:12, fontSize:'0.8rem', color: seedMsg.startsWith('✅') ? 'var(--success)' : 'var(--danger)', background: seedMsg.startsWith('✅') ? 'var(--success-light)' : 'var(--danger-light)', padding:'10px 14px', borderRadius:8, lineHeight:1.6, textAlign:'left' }}>
                {seedMsg}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function XIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/></svg>;
}
