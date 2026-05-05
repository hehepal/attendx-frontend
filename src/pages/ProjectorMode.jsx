import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Minimize2, RefreshCw, Clock, Shield, Wifi } from 'lucide-react';

/**
 * ProjectorMode
 * Full-screen QR display for classroom projectors.
 * Route: /projector/:sessionId
 *
 * Large QR + countdown + session info.
 * Clean white-on-dark layout readable from across a room.
 */
export default function ProjectorMode() {
  const { sessionId } = useParams();
  const navigate       = useNavigate();

  const [qrData,   setQrData]   = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [error,    setError]    = useState('');
  const [session,  setSession]  = useState(null);

  const fetchQR = useCallback(async () => {
    try {
      const { data } = await api.get(`/sessions/${sessionId}/qr`);
      setQrData(data);
      setTimeLeft(data.timeLeft || 30);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Session ended or not found.');
    }
  }, [sessionId]);

  // Load session info for the header
  useEffect(() => {
    api.get(`/sessions/${sessionId}`)
      .then(({ data }) => setSession(data.session))
      .catch(() => {});
    fetchQR();
  }, [sessionId, fetchQR]);

  // Countdown + auto-refresh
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

  const isUrgent = timeLeft <= 8;

  if (error) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <div style={{ color: '#ef4444', fontSize: '1.2rem' }}>{error}</div>
        <button className="btn btn-ghost" onClick={() => navigate(-1)}>← Go Back</button>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 32,
      userSelect: 'none'
    }}>

      {/* Exit button top-right */}
      <button
        onClick={() => navigate(-1)}
        style={{
          position: 'fixed', top: 20, right: 20,
          background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
          color: '#94a3b8', borderRadius: 8, padding: '8px 14px',
          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
          fontSize: '0.85rem'
        }}
      >
        <Minimize2 size={15} /> Exit Projector
      </button>

      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={{ fontSize: '0.85rem', color: '#6366f1', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>
          AttendX — Live Attendance
        </div>
        {session && (
          <>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: '#f1f5f9', margin: '0 0 6px' }}>
              {session.class?.name}
            </h1>
            <div style={{ color: '#94a3b8', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <span>{session.class?.subject}</span>
              <span>•</span>
              {session.mode === 'simple'
                ? <span style={{ color: '#3b82f6', display: 'flex', alignItems: 'center', gap: 4 }}><Wifi size={14} /> Simple Mode</span>
                : <span style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 4 }}><Shield size={14} /> Secure Mode</span>
              }
            </div>
          </>
        )}
      </div>

      {/* QR Code */}
      <div style={{
        background: '#ffffff',
        borderRadius: 24,
        padding: 24,
        boxShadow: '0 0 80px rgba(99,102,241,0.3)',
        marginBottom: 28
      }}>
        {qrData
          ? <img src={qrData.qrImage} alt="QR Code" style={{ display: 'block', width: 340, height: 340, borderRadius: 8 }} />
          : <div style={{ width: 340, height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
              <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite' }} />
            </div>
        }
      </div>

      {/* Timer */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        background: 'rgba(255,255,255,0.05)', borderRadius: 100,
        padding: '10px 24px', marginBottom: 20,
        border: `1px solid ${isUrgent ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.1)'}`
      }}>
        <Clock size={18} color={isUrgent ? '#ef4444' : '#94a3b8'} />
        <span style={{
          fontSize: '1.1rem', fontWeight: 700,
          color: isUrgent ? '#ef4444' : '#f1f5f9',
          animation: isUrgent ? 'pulse 1s infinite' : 'none'
        }}>
          QR refreshes in {timeLeft}s
        </span>
      </div>

      {/* Progress bar */}
      <div style={{ width: 340, height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden', marginBottom: 32 }}>
        <div style={{
          height: '100%',
          width: `${(timeLeft / 30) * 100}%`,
          background: isUrgent ? '#ef4444' : '#6366f1',
          borderRadius: 4,
          transition: 'width 1s linear, background 0.3s'
        }} />
      </div>

      {/* Instructions for students */}
      <div style={{
        textAlign: 'center', background: 'rgba(255,255,255,0.04)',
        borderRadius: 12, padding: '16px 32px',
        border: '1px solid rgba(255,255,255,0.08)',
        maxWidth: 480
      }}>
        <div style={{ color: '#64748b', fontSize: '0.85rem', lineHeight: 1.8 }}>
          <strong style={{ color: '#94a3b8' }}>Students:</strong> Open AttendX app → Click "Scan QR Code" → Point camera at this screen
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
}
