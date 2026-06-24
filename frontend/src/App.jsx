import React, { useState } from 'react';

export default function App() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [responseJson, setResponseJson] = useState(null);
  const [error, setError] = useState(null);
  const [userId, setUserId] = useState('PalashNayek_20072004');
  const [emailId, setEmailId] = useState('palash1315.be23@chitkara.edu.in');
  const [collegeRoll, setCollegeRoll] = useState('2310991315');
  const [fieldErrors, setFieldErrors] = useState({});

  const apiUrl = (import.meta && import.meta.env && import.meta.env.VITE_API_URL) || '';

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setResponseJson(null);

    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  // client-side validation for user fields and textarea
  const fe = {};
  if (lines.length === 0) fe.text = 'Please add at least one edge (e.g. A->B)';
  if (!userId || userId.trim() === '') fe.userId = 'user_id is required';
  if (!emailId || emailId.trim() === '') fe.emailId = 'email_id is required';
  if (!collegeRoll || collegeRoll.trim() === '') fe.collegeRoll = 'college_roll_number is required';
  setFieldErrors(fe);
  if (Object.keys(fe).length > 0) return;

  setLoading(true);
    try {
      const res = await fetch(`${apiUrl.replace(/\/$/, '')}/bfhl`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ data: lines, user_id: userId, email_id: emailId, college_roll_number: collegeRoll }),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Server responded ${res.status}: ${txt}`);
      }

  const json = await res.json();
  setResponseJson(json);
    } catch (err) {
      setError(String(err.message || err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-root">
      <style>{`
        .app-root { font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; max-width:900px; margin:40px auto; padding:20px; }
        h1 { margin:0 0 12px 0; font-size:20px; }
        form { display:flex; gap:16px; align-items:flex-start; }
        textarea { width:100%; height:260px; padding:12px; font-size:14px; border:1px solid #ddd; border-radius:6px; resize:vertical; }
        .controls { display:flex; flex-direction:column; gap:8px; min-width:160px; }
        button { background:#0366d6; color:white; border:none; padding:10px 14px; border-radius:6px; cursor:pointer; font-weight:600; }
        button[disabled] { opacity:0.6; cursor:not-allowed; }
        .card { margin-top:18px; padding:12px; border-radius:8px; background:#f8fafc; border:1px solid #e6eef8; }
        pre { white-space:pre-wrap; word-break:break-word; background:#fff; padding:12px; border-radius:6px; border:1px solid #eee; max-height:520px; overflow:auto; }
        .meta { display:flex; gap:8px; align-items:center; font-size:13px; color:#444; }
        .error { color:#b00020; background: #fff5f6; padding:8px 12px; border-radius:6px; border:1px solid #f1c7cb; }
        .example { font-size:13px; color:#666; }
      `}</style>

      <h1>Chitkara BFHL - Frontend</h1>

      <form onSubmit={handleSubmit}>
        <div style={{ flex: 1 }}>
          <label className="example">Enter edges (one per line):</label>
          <textarea
            placeholder={`A->B\nA->C\nB->D`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="edges-input"
          />
          
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <div style={{ flex: 1 }}>
                <label className="example">user_id</label>
                <input value={userId} onChange={(e)=>setUserId(e.target.value)} style={{ width: '100%', padding:8, borderRadius:6, border:'1px solid #ddd' }} />
                {fieldErrors.userId && <div className="error" style={{ marginTop:6 }}>{fieldErrors.userId}</div>}
              </div>
              <div style={{ flex: 1 }}>
                <label className="example">email_id</label>
                <input value={emailId} onChange={(e)=>setEmailId(e.target.value)} style={{ width: '100%', padding:8, borderRadius:6, border:'1px solid #ddd' }} />
                {fieldErrors.emailId && <div className="error" style={{ marginTop:6 }}>{fieldErrors.emailId}</div>}
              </div>
              <div style={{ width:200 }}>
                <label className="example">college_roll_number</label>
                <input value={collegeRoll} onChange={(e)=>setCollegeRoll(e.target.value)} style={{ width: '100%', padding:8, borderRadius:6, border:'1px solid #ddd' }} />
                {fieldErrors.collegeRoll && <div className="error" style={{ marginTop:6 }}>{fieldErrors.collegeRoll}</div>}
              </div>
            </div>
            <div style={{ marginTop: 8 }} className="example">Trimmed non-empty lines are sent as an array in the body: {'{ data: ["A->B","A->C"] }'}</div>
        </div>

        <div className="controls">
          <button type="submit" disabled={loading}>
            {loading ? 'Sending...' : 'Submit'}
          </button>
          <button
            type="button"
            onClick={() => {
              setText('');
              setResponseJson(null);
              setError(null);
            }}
            style={{ background: '#e6eef8', color: '#0366d6', fontWeight:600 }}
          >
            Clear
          </button>
          <div className="meta">API: <strong style={{ marginLeft:6 }}>{apiUrl || '<VITE_API_URL not set>'}</strong></div>
        </div>
      </form>

      {error && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="error">Error: {error}</div>
        </div>
      )}

      {responseJson && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Response</strong>
            <span className="meta">Status: <em>200 OK</em></span>
          </div>
          <pre>{JSON.stringify(responseJson, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
