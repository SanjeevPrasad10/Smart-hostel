import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import ChatAssistant from '../components/ChatAssistant';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { fmtDate, todayISO } from '../utils';

const NAV = [
  { key: 'complaints', label: 'Complaints', icon: '📋' },
  { key: 'emergency', label: 'Emergency', icon: '🚨' },
  { key: 'visitors', label: 'Visitors / QR', icon: '🎫' },
  { key: 'laundry', label: 'Laundry', icon: '🧺' },
  { key: 'meals', label: 'Meals', icon: '🍽️' },
  { key: 'assistant', label: 'AI Assistant', icon: '🤖' },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('complaints');
  const [banner, setBanner] = useState('');

  useSocketEvent('complaint:update', (c) => { if (c.student_id === user.id) loadComplaints(); });
  useSocketEvent('visitor:update', (v) => { if (v.student_id === user.id) loadVisitors(); });

  // ---- Complaints ----
  const [complaintText, setComplaintText] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [aiResult, setAiResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadComplaints = useCallback(async () => {
    const rows = await client.get('/complaints');
    setComplaints(rows);
  }, []);

  async function submitComplaint() {
    const description = complaintText.trim();
    if (!description) return;
    setSubmitting(true);
    setAiResult(null);
    try {
      const data = await client.post('/complaints', { description });
      setAiResult(data.ai);
      setComplaintText('');
      loadComplaints();
    } catch (e) {
      setAiResult({ error: e.message });
    } finally {
      setSubmitting(false);
    }
  }

  // ---- Emergency ----
  const [alertType, setAlertType] = useState('Fire');
  const [alertMsg, setAlertMsg] = useState('');

  async function triggerAlert() {
    if (!confirm(`Send a ${alertType} emergency alert to warden & security?`)) return;
    try {
      await client.post('/alerts', { type: alertType, message: alertMsg });
      setBanner(`🚨 ${alertType} alert sent! Warden and security have been notified.`);
      setAlertMsg('');
    } catch (e) {
      alert(e.message);
    }
  }

  // ---- Visitors ----
  const [visitors, setVisitors] = useState([]);
  const [vName, setVName] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vPurpose, setVPurpose] = useState('');
  const [vDate, setVDate] = useState(todayISO());

  const loadVisitors = useCallback(async () => {
    const rows = await client.get('/visitors');
    setVisitors(rows);
  }, []);

  async function requestVisitor() {
    if (!vName || !vDate) return alert('Visitor name and date are required');
    try {
      await client.post('/visitors', { visitor_name: vName, visitor_phone: vPhone, purpose: vPurpose, visit_date: vDate });
      setVName(''); setVPhone(''); setVPurpose('');
      loadVisitors();
    } catch (e) { alert(e.message); }
  }

  // ---- Laundry ----
  const [lDate, setLDate] = useState(todayISO());
  const [availability, setAvailability] = useState(null);
  const [bookings, setBookings] = useState([]);

  const loadAvailability = useCallback(async (date) => {
    const data = await client.get(`/laundry/availability?date=${date}`);
    setAvailability(data);
  }, []);

  const loadBookings = useCallback(async () => {
    const rows = await client.get('/laundry/my');
    setBookings(rows);
  }, []);

  async function bookSlot(date, time, machine) {
    try {
      await client.post('/laundry', { slot_date: date, slot_time: time, machine_no: machine });
      loadAvailability(date);
      loadBookings();
    } catch (e) { alert(e.message); }
  }

  async function cancelBooking(id) {
    await client.patch(`/laundry/${id}/cancel`);
    loadBookings();
    loadAvailability(lDate);
  }

  // ---- Meals ----
  const [meals, setMeals] = useState([]);
  const loadMeals = useCallback(async () => {
    const rows = await client.get('/meals/menu');
    setMeals(rows);
  }, []);
  async function markAttendance(mealId, optedIn) {
    await client.post('/meals/attendance', { meal_id: mealId, opted_in: optedIn });
    alert('Attendance recorded!');
  }

  useEffect(() => {
    loadComplaints();
    loadVisitors();
    loadBookings();
    loadMeals();
    loadAvailability(todayISO());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Layout navItems={NAV} activeKey={tab} onNavChange={setTab} title="Student Dashboard" subtitle="Raise complaints, book laundry, track meals, and more">
      {banner && <div className="alert-banner">{banner}</div>}

      {tab === 'complaints' && (
        <div className="grid">
          <div className="card">
            <h3>Raise a Complaint</h3>
            <p className="card-subtitle">Describe the issue in plain English — AI classifies category, priority, and assigns the right staff.</p>
            <div className="field">
              <textarea rows={4} value={complaintText} onChange={(e) => setComplaintText(e.target.value)}
                placeholder="e.g. There is smoke coming from the electrical panel in the corridor." />
            </div>
            <button className="btn accent" onClick={submitComplaint} disabled={submitting}>
              {submitting ? '🤖 AI is classifying...' : 'Submit Complaint'}
            </button>

            {aiResult && !aiResult.error && (
              <div className="card" style={{ marginTop: 14, background: 'var(--bg)' }}>
                <b>AI Classification</b>
                <span className="ai-tag" style={{ marginLeft: 8 }}>{aiResult.source === 'llm' ? '🧠 LLM' : '⚙️ Rule-based fallback'}</span>
                <p style={{ margin: '10px 0' }}>
                  Category: <b>{aiResult.category}</b> &nbsp;|&nbsp;
                  Priority: <Badge>{aiResult.priority}</Badge> &nbsp;|&nbsp;
                  Assigned to: <b>{aiResult.assigned_role}</b>
                </p>
                <p className="muted">{aiResult.reasoning}</p>
              </div>
            )}
            {aiResult?.error && <div className="error-msg" style={{ marginTop: 10 }}>{aiResult.error}</div>}
          </div>

          <div className="card">
            <h3>My Complaints</h3>
            {complaints.length === 0 ? <EmptyState emoji="📋" text="No complaints yet." /> : (
              complaints.map((c) => (
                <div key={c.id} className="list-row">
                  <div>{c.description}</div>
                  <div style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Badge>{c.priority}</Badge>
                    <Badge>{c.status}</Badge>
                    <span className="muted">{c.category} → {c.assigned_role}</span>
                  </div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{fmtDate(c.created_at)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'emergency' && (
        <div className="card" style={{ maxWidth: 480 }}>
          <h3>🚨 Emergency Alert</h3>
          <p className="card-subtitle">This instantly notifies the warden and security desk with your room number.</p>
          <div className="field">
            <label>Type</label>
            <select value={alertType} onChange={(e) => setAlertType(e.target.value)}>
              <option>Fire</option><option>Medical</option><option>Security</option><option>Other</option>
            </select>
          </div>
          <div className="field">
            <label>Message (optional)</label>
            <input value={alertMsg} onChange={(e) => setAlertMsg(e.target.value)} placeholder="Brief details..." />
          </div>
          <button className="btn danger" onClick={triggerAlert}>🚨 Send Emergency Alert</button>
        </div>
      )}

      {tab === 'visitors' && (
        <div className="grid">
          <div className="card">
            <h3>Request Visitor Approval</h3>
            <div className="field"><label>Visitor Name</label><input value={vName} onChange={(e) => setVName(e.target.value)} /></div>
            <div className="field"><label>Visitor Phone</label><input value={vPhone} onChange={(e) => setVPhone(e.target.value)} /></div>
            <div className="field"><label>Purpose</label><input value={vPurpose} onChange={(e) => setVPurpose(e.target.value)} /></div>
            <div className="field"><label>Visit Date</label><input type="date" value={vDate} onChange={(e) => setVDate(e.target.value)} /></div>
            <button className="btn accent" onClick={requestVisitor}>Request Approval</button>
          </div>
          <div className="card">
            <h3>My Visitor Requests</h3>
            {visitors.length === 0 ? <EmptyState emoji="🎫" text="No requests yet." /> : (
              visitors.map((v) => (
                <div key={v.id} className="list-row">
                  <b>{v.visitor_name}</b> <Badge>{v.status}</Badge>
                  <div className="muted">{v.purpose} — visiting {v.visit_date}</div>
                  {v.status === 'approved' && <div className="muted" style={{ fontFamily: 'monospace' }}>Pass code: {v.qr_code}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'laundry' && (
        <div className="grid">
          <div className="card">
            <h3>Book Laundry Slot</h3>
            <div className="field">
              <label>Date</label>
              <input type="date" value={lDate} onChange={(e) => { setLDate(e.target.value); loadAvailability(e.target.value); }} />
            </div>
            {!availability ? <p className="muted">Pick a date to see slots.</p> : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {availability.availability.map((s, i) => (
                  <button key={i} className="btn sm" disabled={!s.available}
                    style={!s.available ? { opacity: 0.4, background: '#94a3b8' } : {}}
                    onClick={() => bookSlot(lDate, s.slot_time, s.machine_no)}>
                    M{s.machine_no} {s.slot_time}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <h3>My Bookings</h3>
            {bookings.length === 0 ? <EmptyState emoji="🧺" text="No bookings yet." /> : (
              bookings.map((b) => (
                <div key={b.id} className="list-row">
                  {b.slot_date} — {b.slot_time} — Machine {b.machine_no} <Badge>{b.status}</Badge>
                  {b.status === 'booked' && <button className="btn sm danger" style={{ marginLeft: 8 }} onClick={() => cancelBooking(b.id)}>Cancel</button>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'meals' && (
        <div className="card">
          <h3>Today's Menu & Attendance</h3>
          {meals.length === 0 ? <EmptyState emoji="🍽️" text="No menu set for today." /> : (
            meals.map((m) => (
              <div key={m.id} className="list-row">
                <b>{m.meal_type.toUpperCase()}</b> — {m.menu}
                <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                  <button className="btn sm accent" onClick={() => markAttendance(m.id, true)}>I'll eat ✅</button>
                  <button className="btn sm ghost" onClick={() => markAttendance(m.id, false)}>Skipping ❌</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'assistant' && <ChatAssistant />}
    </Layout>
  );
}
