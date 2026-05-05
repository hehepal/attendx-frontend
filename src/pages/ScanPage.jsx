import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { ArrowLeft, Camera, CheckCircle, XCircle, AlertTriangle, MapPin, Shield, Wifi, Info } from 'lucide-react';

export default function ScanPage() {
  const navigate   = useNavigate();
  const html5QrRef = useRef(null);

  const [scanning,   setScanning]   = useState(false);
  const [result,     setResult]     = useState(null);
  const [error,      setError]      = useState('');
  const [gps,        setGps]        = useState(null);
  const [gpsError,   setGpsError]   = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        p => setGps({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => setGpsError('GPS unavailable')
      );
    } else { setGpsError('Not supported'); }
  }, []);

  useEffect(() => () => { stopScanner(); }, []);

  const startScanner = async () => {
    setError(''); setResult(null); setScanning(true);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      html5QrRef.current = new Html5Qrcode('qr-reader-box');
      await html5QrRef.current.start(
        { facingMode:'environment' },
        { fps:10, qrbox:{ width:230, height:230 } },
        async (decoded) => {
          await html5QrRef.current.stop();
          setScanning(false);
          await submitScan(decoded);
        },
        () => {}
      );
    } catch {
      setScanning(false);
      setError('Camera access denied. Please allow camera permission and try again.');
    }
  };

  const stopScanner = async () => {
    try { if (html5QrRef.current) await html5QrRef.current.stop(); } catch {}
    setScanning(false);
  };

  const submitScan = async (rawText) => {
    setSubmitting(true); setError('');
    let parsed;
    try { parsed = JSON.parse(rawText); } catch {
      setError('Invalid QR code. Make sure you are scanning the correct attendance QR.');
      setSubmitting(false); return;
    }
    const { sessionId, token } = parsed;
    if (!sessionId || !token) {
      setError('QR code data is incomplete. Ask the teacher to refresh the QR.');
      setSubmitting(false); return;
    }
    try {
      const { data } = await api.post('/attendance/mark', {
        sessionId, token,
        latitude: gps?.lat || null, longitude: gps?.lng || null,
        cameraAvailable: true
      });
      setResult(data);
    } catch (err) {
      const body = err.response?.data;
      if (body?.verdict || body?.status) {
        setResult({ verdict: body.verdict||body.status, message: body.message||'Already marked.', score: body.score||0, breakdown: body.breakdown||[], mode: body.mode||'secure' });
      } else {
        setError(body?.message || 'Something went wrong. Please try again.');
      }
    } finally { setSubmitting(false); }
  };

  /* ── RESULT SCREEN ── */
  if (result) {
    const cfg = {
      accepted: { Icon: CheckCircle, color:'var(--success)', bg:'var(--success-light)', border:'#86efac', title:'Attendance Marked!', emoji:'✅' },
      review:   { Icon: AlertTriangle,color:'var(--warning)', bg:'var(--warning-light)', border:'#fcd34d', title:'Sent for Review',  emoji:'⚠️' },
      rejected: { Icon: XCircle,      color:'var(--danger)',  bg:'var(--danger-light)',  border:'#fca5a5', title:'Not Accepted',     emoji:'❌' },
    };
    const { Icon, color, bg, border, title, emoji } = cfg[result.verdict] || cfg.rejected;
    const isSimple = result.mode === 'simple';

    return (
      <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
        <div style={{ maxWidth:420, width:'100%', background:'var(--bg2)', borderRadius:20, padding:32, textAlign:'center', border:'1px solid var(--border)', boxShadow:'var(--shadow-lg)' }} className="animate-fade">

          {/* Result icon */}
          <div style={{ width:72, height:72, background:bg, border:`2px solid ${border}`, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
            <Icon size={34} color={color}/>
          </div>

          {/* Mode badge */}
          <div style={{ marginBottom:12 }}>
            {isSimple
              ? <span className="badge badge-info"><Wifi size={10}/> Simple Mode</span>
              : <span className="badge badge-purple"><Shield size={10}/> Secure Mode</span>
            }
          </div>

          {/* Score ring — secure only */}
          {!isSimple && (
            <div className={`score-ring score-${result.verdict}`} style={{ margin:'0 auto 16px' }}>
              {result.score}
            </div>
          )}

          <h2 style={{ fontSize:'1.25rem', fontWeight:800, marginBottom:8, letterSpacing:'-0.02em' }}>
            {emoji} {title}
          </h2>
          <p style={{ color:'var(--text-muted)', fontSize:'0.9rem', marginBottom:20, lineHeight:1.6 }}>
            {result.message}
          </p>

          {/* Score breakdown — secure only */}
          {!isSimple && result.breakdown?.length > 0 && (
            <div style={{ background:'var(--bg3)', borderRadius:12, padding:16, marginBottom:20, textAlign:'left', border:'1px solid var(--border)' }}>
              <div style={{ fontSize:'0.72rem', fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:10 }}>
                Score Breakdown
              </div>
              {result.breakdown.map((b, i) => (
                <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'5px 0', fontSize:'0.8rem', borderBottom: i<result.breakdown.length-1 ? '1px solid var(--border)' : 'none' }}>
                  <span style={{ color: b.passed===true ? 'var(--text)' : 'var(--text-muted)' }}>
                    <span style={{ marginRight:6, color: b.passed===true ? 'var(--success)' : b.passed===false ? 'var(--danger)' : 'var(--text-light)' }}>
                      {b.passed===true ? '✓' : b.passed===false ? '✗' : '–'}
                    </span>
                    {b.check}
                  </span>
                  <span style={{ fontWeight:700, color: b.points>0 ? 'var(--success)' : b.points<0 ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {b.points>0 ? `+${b.points}` : b.points}
                  </span>
                </div>
              ))}
              <div style={{ display:'flex', justifyContent:'space-between', paddingTop:10, fontWeight:800, fontSize:'0.9rem' }}>
                <span>Total Score</span>
                <span style={{ color }}>{result.score}/100</span>
              </div>
            </div>
          )}

          {/* Threshold guide */}
          {!isSimple && (
            <div style={{ background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:10, padding:12, marginBottom:20, fontSize:'0.78rem', textAlign:'left' }}>
              <div style={{ fontWeight:700, marginBottom:6, color:'var(--text)' }}>Score Thresholds</div>
              <div style={{ color:'var(--success)', marginBottom:2 }}>🟢 80–100 → Accepted automatically</div>
              <div style={{ color:'var(--warning)', marginBottom:2 }}>🟡 60–79  → Teacher review needed</div>
              <div style={{ color:'var(--danger)' }}>🔴  0–59  → Rejected automatically</div>
            </div>
          )}

          <div style={{ display:'flex', gap:10 }}>
            <button className="btn btn-ghost" style={{ flex:1 }} onClick={() => navigate('/student')}>← Dashboard</button>
            {result.verdict !== 'accepted' && (
              <button className="btn btn-primary" style={{ flex:1 }} onClick={() => setResult(null)}>Try Again</button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ── SCANNER SCREEN ── */
  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', padding:20 }}>
      <div style={{ maxWidth:500, margin:'0 auto' }}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => { stopScanner(); navigate('/student'); }}>
            <ArrowLeft size={15}/>
          </button>
          <div>
            <h1 style={{ fontSize:'1.2rem', fontWeight:800, letterSpacing:'-0.02em' }}>Scan Attendance QR</h1>
            <p className="text-muted" style={{ fontSize:'0.82rem' }}>Point your camera at the teacher's screen</p>
          </div>
        </div>

        {/* GPS pill */}
        <div style={{ display:'inline-flex', alignItems:'center', gap:7, marginBottom:16, padding:'6px 14px', background:'var(--bg2)', borderRadius:100, border:'1px solid var(--border)', fontSize:'0.78rem', boxShadow:'var(--shadow-sm)' }}>
          <div style={{ width:8, height:8, borderRadius:'50%', background: gps ? 'var(--success)' : 'var(--text-light)' }}/>
          {gps
            ? <span style={{ color:'var(--success)', fontWeight:600 }}>GPS ready</span>
            : <span className="text-muted">{gpsError || 'Getting location…'}</span>
          }
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Camera box */}
        <div style={{ background:'var(--bg2)', borderRadius:20, border:'1px solid var(--border)', overflow:'hidden', marginBottom:20, boxShadow:'var(--shadow)' }}>
          {!scanning ? (
            <div style={{ padding:'52px 32px', textAlign:'center' }}>
              <div style={{ width:80, height:80, borderRadius:20, background:'var(--primary-light)', border:'2px solid var(--primary)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px' }}>
                <Camera size={34} color="var(--primary)"/>
              </div>
              <h3 style={{ fontWeight:800, marginBottom:8, fontSize:'1.1rem', letterSpacing:'-0.02em' }}>Ready to Scan</h3>
              <p className="text-muted" style={{ marginBottom:24, fontSize:'0.875rem', lineHeight:1.6, maxWidth:280, margin:'0 auto 24px' }}>
                Your teacher must have an active session. Ask them to show the QR code.
              </p>
              <button className="btn btn-primary btn-lg btn-full" onClick={startScanner} disabled={submitting}>
                <Camera size={18}/> Activate Camera
              </button>
            </div>
          ) : (
            <div>
              <div id="qr-reader-box" style={{ width:'100%' }}/>
              <div style={{ padding:'14px 20px', textAlign:'center', borderTop:'1px solid var(--border)', background:'var(--bg3)' }}>
                <div style={{ color:'var(--warning)', fontSize:'0.875rem', marginBottom:12, fontWeight:600 }}>
                  📷 Scanning — hold your phone steady
                </div>
                <button className="btn btn-danger btn-sm" onClick={stopScanner}>Cancel</button>
              </div>
            </div>
          )}
        </div>

        {submitting && (
          <div className="alert alert-info">⏳ Verifying with server…</div>
        )}

        {/* How it works */}
        <div style={{ background:'var(--bg2)', borderRadius:14, padding:18, border:'1px solid var(--border)', boxShadow:'var(--shadow-sm)' }}>
          <div style={{ fontWeight:700, marginBottom:12, display:'flex', alignItems:'center', gap:6, fontSize:'0.875rem' }}>
            <Info size={15} color="var(--text-muted)"/> How it works
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <div style={{ display:'flex', alignItems:'start', gap:10, fontSize:'0.8rem' }}>
              <span className="badge badge-info" style={{ marginTop:1, flexShrink:0 }}><Wifi size={9}/> Simple</span>
              <span style={{ color:'var(--text-muted)', lineHeight:1.5 }}>Any valid scan = instant ✅ Present. Works for online/remote classes.</span>
            </div>
            <div style={{ display:'flex', alignItems:'start', gap:10, fontSize:'0.8rem' }}>
              <span className="badge badge-purple" style={{ marginTop:1, flexShrink:0 }}><Shield size={9}/> Secure</span>
              <span style={{ color:'var(--text-muted)', lineHeight:1.5 }}>Confidence score 0–100 from QR validity, time window, GPS, camera, and replay checks. Score ≥80 accepted.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
