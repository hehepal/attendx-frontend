import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, X, Download } from 'lucide-react';
import api from '../api/axios';

/**
 * CSVImport
 * Teacher uploads a CSV/Excel exported from college portal.
 * Expected columns (flexible): Name, Email, RollNumber, Department
 *
 * Props:
 *   classId   - enroll parsed students into this class
 *   onSuccess - callback after successful import
 */
export default function CSVImport({ classId, onSuccess }) {
  const inputRef               = useRef(null);
  const [preview,  setPreview] = useState([]);   // parsed rows
  const [errors,   setErrors]  = useState([]);
  const [stage,    setStage]   = useState('idle'); // idle | preview | importing | done
  const [results,  setResults] = useState(null);
  const [fileName, setFileName]= useState('');

  /* ── Parse CSV/TSV text ── */
  const parseCSV = (text) => {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return { rows: [], errs: ['File appears empty'] };

    // Auto-detect delimiter
    const delim = lines[0].includes('\t') ? '\t' : ',';
    const headers = lines[0].split(delim).map(h => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));

    // Map column names flexibly
    const col = (aliases) => {
      for (const a of aliases) {
        const idx = headers.findIndex(h => h.includes(a));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const nameIdx   = col(['name', 'studentname', 'fullname']);
    const emailIdx  = col(['email', 'mail', 'emailid']);
    const rollIdx   = col(['roll', 'enrollment', 'regno', 'rollno', 'id']);
    const deptIdx   = col(['dept', 'department', 'branch', 'course']);

    if (nameIdx === -1 && emailIdx === -1) {
      return { rows: [], errs: ['Could not find Name or Email column. Make sure your CSV has these headers.'] };
    }

    const rows = [], errs = [];
    lines.slice(1).forEach((line, i) => {
      if (!line.trim()) return;
      const cols = line.split(delim).map(c => c.trim().replace(/^"|"$/g, ''));
      const row = {
        name:       nameIdx  !== -1 ? cols[nameIdx]  : '',
        email:      emailIdx !== -1 ? cols[emailIdx] : '',
        rollNumber: rollIdx  !== -1 ? cols[rollIdx]  : '',
        department: deptIdx  !== -1 ? cols[deptIdx]  : '',
      };
      if (!row.name && !row.email) {
        errs.push(`Row ${i + 2}: No name or email — skipped`);
        return;
      }
      if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
        errs.push(`Row ${i + 2}: Invalid email "${row.email}" — skipped`);
        return;
      }
      rows.push(row);
    });

    return { rows, errs };
  };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setErrors([]);
    setPreview([]);
    setStage('idle');

    const reader = new FileReader();
    reader.onload = (ev) => {
      const { rows, errs } = parseCSV(ev.target.result);
      setPreview(rows);
      setErrors(errs);
      if (rows.length > 0) setStage('preview');
      else setStage('idle');
    };
    reader.readAsText(file);
  };

  const doImport = async () => {
    if (!preview.length) return;
    setStage('importing');
    try {
      const { data } = await api.post(`/classes/${classId}/import-students`, {
        students: preview
      });
      setResults(data);
      setStage('done');
      onSuccess?.();
    } catch (err) {
      setErrors([err.response?.data?.message || 'Import failed']);
      setStage('preview');
    }
  };

  const reset = () => {
    setPreview([]); setErrors([]); setResults(null);
    setStage('idle'); setFileName('');
    if (inputRef.current) inputRef.current.value = '';
  };

  /* ── Download sample CSV ── */
  const downloadSample = () => {
    const csv = 'Name,Email,RollNumber,Department\nRahul Gupta,rahul@example.com,CS2101,Computer Science\nPriya Singh,priya@example.com,CS2102,Computer Science';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'sample_students.csv';
    a.click();
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
        <div>
          <div style={{ fontWeight:700, fontSize:'0.9rem' }}>Import Students from CSV</div>
          <div className="text-muted" style={{ fontSize:'0.78rem' }}>
            Export student list from college portal → Upload here
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={downloadSample}>
          <Download size={13}/> Sample CSV
        </button>
      </div>

      {/* Drop zone */}
      {stage === 'idle' && (
        <div
          onClick={() => inputRef.current?.click()}
          style={{ border:'2px dashed var(--border)', borderRadius:12, padding:'28px 20px', textAlign:'center', cursor:'pointer', transition:'all 0.15s', background:'var(--bg3)' }}
          onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary)'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
        >
          <Upload size={28} color="var(--text-muted)" style={{ marginBottom:10 }}/>
          <div style={{ fontWeight:600, marginBottom:4 }}>Click to upload CSV or Excel</div>
          <div className="text-muted" style={{ fontSize:'0.78rem' }}>
            Supports .csv, .tsv files exported from any ERP
          </div>
          <input ref={inputRef} type="file" accept=".csv,.tsv,.txt" style={{ display:'none' }} onChange={handleFile}/>
        </div>
      )}

      {/* Errors */}
      {errors.length > 0 && (
        <div style={{ background:'var(--warning-light)', border:'1px solid #fcd34d', borderRadius:10, padding:12, marginTop:12, fontSize:'0.8rem' }}>
          <div style={{ fontWeight:700, color:'var(--warning)', marginBottom:6 }}>⚠ Warnings</div>
          {errors.map((e,i) => <div key={i} style={{ color:'var(--warning)' }}>{e}</div>)}
        </div>
      )}

      {/* Preview table */}
      {stage === 'preview' && preview.length > 0 && (
        <div style={{ marginTop:14 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
            <div style={{ fontWeight:600, fontSize:'0.875rem' }}>
              <FileText size={14} style={{ verticalAlign:'middle', marginRight:6 }}/>
              {preview.length} students ready to import
            </div>
            <button className="btn btn-ghost btn-sm" onClick={reset}><X size={13}/> Clear</button>
          </div>

          <div style={{ maxHeight:220, overflowY:'auto', border:'1px solid var(--border)', borderRadius:10 }}>
            <table style={{ fontSize:'0.8rem' }}>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Roll No</th><th>Dept</th></tr>
              </thead>
              <tbody>
                {preview.map((r,i) => (
                  <tr key={i}>
                    <td style={{ fontWeight:500 }}>{r.name||'—'}</td>
                    <td style={{ color:'var(--text-muted)' }}>{r.email||'—'}</td>
                    <td>{r.rollNumber||'—'}</td>
                    <td>{r.department||'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display:'flex', gap:8, marginTop:12 }}>
            <button className="btn btn-primary" onClick={doImport}>
              <Upload size={14}/> Import {preview.length} Students
            </button>
            <button className="btn btn-ghost btn-sm" onClick={reset}>Cancel</button>
          </div>
        </div>
      )}

      {/* Importing spinner */}
      {stage === 'importing' && (
        <div style={{ textAlign:'center', padding:24, color:'var(--text-muted)' }}>
          <div style={{ width:32, height:32, border:'3px solid var(--primary)', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 12px' }}/>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          Importing students…
        </div>
      )}

      {/* Done */}
      {stage === 'done' && results && (
        <div style={{ background:'var(--success-light)', border:'1px solid #86efac', borderRadius:12, padding:16, marginTop:12 }}>
          <CheckCircle size={20} color="var(--success)" style={{ marginBottom:8 }}/>
          <div style={{ fontWeight:700, color:'var(--success)', marginBottom:4 }}>Import Complete!</div>
          <div style={{ fontSize:'0.82rem', lineHeight:1.8, color:'var(--text)' }}>
            <div>✓ Created: <strong>{results.created}</strong> new accounts</div>
            <div>✓ Enrolled: <strong>{results.enrolled}</strong> students</div>
            {results.skipped > 0 && <div>⚠ Skipped: <strong>{results.skipped}</strong> (already enrolled)</div>}
          </div>
          <button className="btn btn-ghost btn-sm" style={{ marginTop:10 }} onClick={reset}>Import More</button>
        </div>
      )}
    </div>
  );
}
