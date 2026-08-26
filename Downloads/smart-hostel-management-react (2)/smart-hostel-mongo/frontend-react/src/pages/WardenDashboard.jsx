import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import client from '../api/client';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { fmtDate, todayISO } from '../utils';

const NAV = [
  { key: 'alerts', label: 'Emergency Alerts', icon: '🚨' },
  { key: 'complaints', label: 'All Complaints', icon: '📋' },
  { key: 'visitors', label: 'Visitor Approvals', icon: '🎫' },
  { key: 'menu', label: 'Meal Menu', icon: '🍽️' },
];

export default function WardenDashboard() {
  const [tab, setTab] = useState('alerts');
  const [banner, setBanner] = useState('');

  const [alerts, setAlerts] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [visitors, setVisitors] = useState([]);

  const loadAlerts = useCallback(async () => setAlerts(await client.get('/alerts')), []);
  const loadComplaints = useCallback(async () => setComplaints(await client.get('/complaints')), []);
  const loadVisitors = useCallback(async () => setVisitors((await client.get('/visitors')).filter((v) => v.status === 'pending')), []);

  useSocketEvent('emergency:broadcast', (alert) => {
    setBanner(`🚨 NEW ALERT: ${alert.type} — ${alert.student_name || ''} (Room ${alert.room || alert.room_no || '?'}) — ${alert.message || ''}`);
    loadAlerts();
  });
  useSocketEvent('complaint:new', loadComplaints);
  useSocketEvent('complaint:update', loadComplaints);
  useSocketEvent('visitor:new', loadVisitors);
  useSocketEvent('visitor:update', loadVisitors);

  useEffect(() => { loadAlerts(); loadComplaints(); loadVisitors(); }, [loadAlerts, loadComplaints, loadVisitors]);

  async function ackAlert(id, status) {
    await client.patch(`/alerts/${id}/status`, { status });
    loadAlerts();
  }

  async function decide(id, decision) {
    const data = await client.patch(`/visitors/${id}/decision`, { decision });
    if (data.qr_image) {
      const w = window.open('', '_blank', 'width=350,height=420');
      w.document.write(`<h3>Visitor Pass</h3><img src="${data.qr_image}" width="280" /><p>${data.visitor.visitor_name} — ${data.visitor.visit_date}</p>`);
    }
    loadVisitors();
  }

  const [mealType, setMealType] = useState('breakfast');
  const [mealMenu, setMealMenu] = useState('');
  async function setMenu() {
    await client.post('/meals/menu', { meal_date: todayISO(), meal_type: mealType, menu: mealMenu });
    alert('Menu saved!');
    setMealMenu('');
  }

  return (
    <Layout navItems={NAV} activeKey={tab} onNavChange={setTab} title="Warden Dashboard" subtitle="Approvals, complaints, and hostel operations">
      {banner && <div className="alert-banner">{banner}</div>}

      {tab === 'alerts' && (
        <div className="card">
          <h3>Active Emergency Alerts</h3>
          {alerts.length === 0 ? <EmptyState emoji="✅" text="No alerts." /> : (
            alerts.map((a) => (
              <div key={a.id} className="list-row">
                <b>{a.type}</b> — {a.student_name} (Room {a.room_no || '-'}) <Badge variant={a.status === 'active' ? 'Critical' : 'resolved'}>{a.status}</Badge>
                <div className="muted">{a.message} — {fmtDate(a.created_at)}</div>
                {a.status === 'active' && (
                  <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                    <button className="btn sm" onClick={() => ackAlert(a.id, 'acknowledged')}>Acknowledge</button>
                    <button className="btn sm" onClick={() => ackAlert(a.id, 'resolved')}>Mark Resolved</button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'complaints' && (
        <div className="card">
          <h3>All Complaints <span className="muted" style={{ fontWeight: 400 }}>(AI-classified)</span></h3>
          {complaints.length === 0 ? <EmptyState emoji="📋" text="No complaints." /> : (
            <table>
              <thead><tr><th>Description</th><th>Category</th><th>Priority</th><th>Assigned</th><th>Status</th><th>AI</th></tr></thead>
              <tbody>
                {complaints.map((c) => (
                  <tr key={c.id}>
                    <td>{c.description.slice(0, 60)}</td>
                    <td>{c.category}</td>
                    <td><Badge>{c.priority}</Badge></td>
                    <td>{c.assigned_role}</td>
                    <td><Badge>{c.status}</Badge></td>
                    <td className="muted">{c.ai_source === 'llm' ? '🧠' : '⚙️'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'visitors' && (
        <div className="card">
          <h3>Pending Visitor Requests</h3>
          {visitors.length === 0 ? <EmptyState emoji="🎫" text="No pending requests." /> : (
            visitors.map((v) => (
              <div key={v.id} className="list-row">
                <b>{v.visitor_name}</b> for {v.student_name} (Room {v.room_no})
                <div className="muted">{v.purpose} — {v.visit_date}</div>
                <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                  <button className="btn sm" onClick={() => decide(v.id, 'approved')}>Approve</button>
                  <button className="btn sm danger" onClick={() => decide(v.id, 'rejected')}>Reject</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'menu' && (
        <div className="card" style={{ maxWidth: 420 }}>
          <h3>Set Today's Meal Menu</h3>
          <div className="field">
            <label>Meal Type</label>
            <select value={mealType} onChange={(e) => setMealType(e.target.value)}>
              <option>breakfast</option><option>lunch</option><option>snacks</option><option>dinner</option>
            </select>
          </div>
          <div className="field"><label>Menu</label><input value={mealMenu} onChange={(e) => setMealMenu(e.target.value)} placeholder="e.g. Dal, Rice, Roti" /></div>
          <button className="btn accent" onClick={setMenu}>Save Menu</button>
        </div>
      )}
    </Layout>
  );
}
