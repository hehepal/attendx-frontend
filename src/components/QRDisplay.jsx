import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Clock, Wifi } from 'lucide-react';
import api from '../api/axios';

export default function QRDisplay({ sessionId, onExpire }) {
  const [qrData,   setQrData]   = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const fetchQR = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/sessions/${sessionId}/qr`);
      setQrData(data);
      setTimeLeft(data.timeLeft || 30);
      setError('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load QR';
      setError(msg);
      if (msg.includes('not active')) onExpire?.();
    } finally { setLoading(false); }
  }, [sessionId, onExpire]);

  useEffect(() => { fetchQR(); }, [fetchQR]);

  useEffect(() => {
    if (!qrData) return;
    const iv = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { fetchQR(); return 30; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [qrData, fetchQR]);

  const isUrgent  = timeLeft <= 8;
  const pct       = (timeLeft / 30) * 100;
  const timerColor = isUrgent ? 'var(--danger)' : 'var(--warning)';

  if (error) {
    return (
      <div style={{ textAlign:'center', padding:32, color:'var(--danger)' }}>
        <div style={{ marginBottom:12 }}>{error}</div>
        <button className="btn btn-ghost btn-sm" onClick={fetchQR}>Retry</button>
      </div>
    );
  }

  if (!qrData || loading) {
    return (
      <div style={{ textAlign:'center', padding:48, color:'var(--text-muted)' }}>
        <RefreshCw size={28} style={{ animation:'spin 1s linear infinite', marginBottom:12 }}/>
        <div style={{ fontSize:'0.875rem' }}>Generating QR…</div>
        <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <div style={{ textAlign:'center' }}>
      {/* QR image with white frame */}
      <div style={{ display:'inline-block', background:'#fff', borderRadius:16, padding:14, boxShadow:'0 4px 20px rgba(0,0,0,0.1)', border:'1px solid var(--border)', marginBottom:16 }}>
        <img src={qrData.qrImage} alt="Attendance QR" style={{ display:'block', width:240, height:240, borderRadius:6 }}/>
      </div>

      {/* Circular timer */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginBottom:10 }}>
        <svg width="22" height="22" viewBox="0 0 22 22" style={{ transform:'rotate(-90deg)' }}>
          <circle cx="11" cy="11" r="9" fill="none" stroke="var(--border)" strokeWidth="2.5"/>
          <circle cx="11" cy="11" r="9" fill="none" stroke={timerColor} strokeWidth="2.5"
            strokeDasharray={`${(pct/100)*56.5} 56.5`} strokeLinecap="round"
            style={{ transition:'stroke-dasharray 1s linear, stroke 0.3s' }}/>
        </svg>
        <span style={{ fontSize:'0.875rem', fontWeight:700, color:timerColor, fontVariantNumeric:'tabular-nums' }}>
          {timeLeft}s
        </span>
        <span style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>until refresh</span>
      </div>

      {/* Progress bar */}
      <div className="progress-bar-bg" style={{ marginBottom:14 }}>
        <div className="progress-bar" style={{
          width:`${pct}%`,
          background: isUrgent ? 'var(--danger)' : 'var(--primary)',
          transition:'width 1s linear, background 0.3s'
        }}/>
      </div>

      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
        <span style={{ fontSize:'0.78rem', color:'var(--text-muted)' }}>
          📱 Students: open app → Scan QR Code
        </span>
        <button className="btn btn-ghost btn-sm" style={{ padding:'4px 10px' }} onClick={fetchQR}>
          <RefreshCw size={12}/> Now
        </button>
      </div>
    </div>
  );
}
