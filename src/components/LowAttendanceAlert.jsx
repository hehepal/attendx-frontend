import { AlertTriangle, X } from 'lucide-react';
import { useState } from 'react';

export default function LowAttendanceAlert({ summary = [], threshold = 75 }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const atRisk = summary.filter(s => s.total > 0 && s.percentage < threshold);
  if (atRisk.length === 0) return null;

  return (
    <div style={{
      background:'var(--danger-light)', border:'1px solid #fca5a5',
      borderRadius:12, padding:'14px 18px', marginBottom:20,
      display:'flex', alignItems:'flex-start', gap:12, animation:'fadeIn 0.3s ease'
    }}>
      <div style={{ width:36, height:36, borderRadius:10, background:'#fee2e2', border:'1px solid #fca5a5', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        <AlertTriangle size={18} color="var(--danger)"/>
      </div>
      <div style={{ flex:1 }}>
        <div style={{ fontWeight:700, color:'var(--danger)', marginBottom:6, fontSize:'0.9rem' }}>
          Attendance Warning — Below {threshold}%
        </div>
        <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:8 }}>
          {atRisk.map(s => (
            <div key={s.class._id} style={{ background:'#fff', border:'1px solid #fca5a5', borderRadius:8, padding:'5px 12px', fontSize:'0.82rem', display:'flex', alignItems:'center', gap:6 }}>
              <span style={{ fontWeight:600 }}>{s.class.name}</span>
              <span style={{ fontWeight:800, color:'var(--danger)' }}>{s.percentage}%</span>
              <span style={{ color:'var(--text-muted)' }}>({s.present}/{s.total})</span>
            </div>
          ))}
        </div>
        <div style={{ fontSize:'0.78rem', color:'#b91c1c' }}>
          Students below 75% may be barred from examinations. Contact your teacher if records are incorrect.
        </div>
      </div>
      <button onClick={() => setDismissed(true)}
        style={{ background:'none', border:'none', color:'#b91c1c', cursor:'pointer', padding:2, flexShrink:0 }}>
        <X size={16}/>
      </button>
    </div>
  );
}
