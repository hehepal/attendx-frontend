import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, LogIn, CheckCircle } from 'lucide-react';
import api from '../api/axios';

/**
 * EnrollByCode
 * Students enter a 6-character class code to self-enroll.
 * Route: /student/enroll
 *
 * The class code is shown on the teacher's class card.
 * Teacher shares this code verbally or on the board.
 */
export default function EnrollByCode() {
  const navigate = useNavigate();
  const [code,    setCode]    = useState('');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [success, setSuccess] = useState(null); // enrolled class info

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.trim().length < 4) {
      setError('Please enter a valid class code.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/classes/enroll-by-code', {
        code: code.trim().toUpperCase()
      });
      setSuccess(data.class);
    } catch (err) {
      setError(err.response?.data?.message || 'Enrollment failed. Check the code and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div style={{ maxWidth: 420, width: '100%', background: 'var(--bg2)', borderRadius: 20, padding: 32, textAlign: 'center', border: '1px solid var(--border)' }}>
          <CheckCircle size={56} color="var(--success)" style={{ marginBottom: 16 }} />
          <h2 style={{ marginBottom: 8 }}>Enrolled Successfully! 🎉</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
            You have joined <strong>{success.name}</strong> ({success.subject}).
          </p>
          <div style={{ background: 'var(--bg3)', borderRadius: 10, padding: 16, marginBottom: 24, fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ color: 'var(--text-muted)' }}>Class</span>
              <span style={{ fontWeight: 600 }}>{success.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ color: 'var(--text-muted)' }}>Subject</span>
              <span>{success.subject}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Code</span>
              <span className="badge badge-info">{success.code}</span>
            </div>
          </div>
          <button className="btn btn-primary btn-full" onClick={() => navigate('/student')}>
            Go to Dashboard →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ maxWidth: 420, width: '100%' }}>

        {/* Back */}
        <button className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }} onClick={() => navigate('/student')}>
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        <div style={{ background: 'var(--bg2)', borderRadius: 20, padding: 32, border: '1px solid var(--border)' }}>

          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ width: 64, height: 64, background: 'rgba(99,102,241,0.15)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <BookOpen size={28} color="var(--primary)" />
            </div>
            <h2 style={{ marginBottom: 6 }}>Join a Class</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.6 }}>
              Ask your teacher for the 6-character class code and enter it below to enroll.
            </p>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Class Code</label>
              <input
                className="form-input"
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. AB12CD"
                maxLength={8}
                style={{
                  fontSize: '1.5rem', textAlign: 'center',
                  letterSpacing: '0.2em', fontWeight: 700,
                  padding: '14px'
                }}
                autoFocus
              />
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6 }}>
                The code is visible on your teacher's class card. It looks like "AB12CD".
              </div>
            </div>

            <button
              className="btn btn-primary btn-full btn-lg"
              type="submit"
              disabled={loading || code.trim().length < 4}
            >
              <LogIn size={17} />
              {loading ? 'Enrolling…' : 'Join Class'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
