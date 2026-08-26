import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import client from '../api/client';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { fmtDate } from '../utils';

const NAV = [
  { key: 'scan', label: 'Scan QR / Visitors', icon: '🎫' },
  { key: 'alerts', label: 'Emergency Alerts', icon: '🚨' },
];

export default function SecurityDashboard() {
  const [tab, setTab] = useState('scan');
  const [banner, setBanner] = useState('');
  const [token, setToken] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [visitors, setVisitors] = useState([]);

  const loadAlerts = useCallback(async () => setAlerts(await client.get('/alerts')), []);
  const loadVisitors = useCallback(async () => setVisitors((await client.get('/visitors')).filter((v) => ['approved', 'checked_in'].includes(v.status))), []);

  useSocketEvent('emergency:broadcast', (alert) => {
    setBanner(`🚨 NEW ALERT: ${alert.type} — ${alert.student_name || ''} (Room ${alert.room || alert.room_no || '?'}) — ${alert.message || ''}`);
    loadAlerts();
  });
  useSocketEvent('visitor:update', loadVisitors);

  useEffect(() => { loadAlerts(); loadVisitors(); }, [loadAlerts, loadVisitors]);

  async function scanQR() {
    if (!token.trim()) return;
    try {
      const data = await client.post('/visitors/scan', { token: token.trim() });
      setScanResult({ ok: true, message: `✅ ${data.message}: ${data.visitor.visitor_name}` });
      setToken('');
      loadVisitors();
    } catch (e) {
      setScanResult({ ok: false, message: e.message });
    }
  }

  return (
    <Layout navItems={NAV} activeKey={tab} onNavChange={setTab} title="Security Dashboard" subtitle="Gate entry and emergency monitoring">
      {banner && <div className="alert-banner">{banner}</div>}

      {tab === 'scan' && (
        <div className="grid">
          <div className="card">
            <h3>🎫 Scan Visitor QR Pass</h3>
            <p className="card-subtitle">Type or scan the pass code printed on the visitor's QR ticket.</p>
            <div className="field">
              <label>Pass Code</label>
              <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="e.g. VISITOR-1-1D0C48D4"
                onKeyDown={(e) => e.key === 'Enter' && scanQR()} />
            </div>
            <button className="btn accent" onClick={scanQR}>Check In Visitor</button>
            {scanResult && <p className={scanResult.ok ? 'success-msg' : 'error-msg'} style={{ marginTop: 10 }}>{scanResult.message}</p>}
          </div>
          <div className="card">
            <h3>Today's Approved Visitors</h3>
            {visitors.length === 0 ? <EmptyState emoji="🎫" text="No approved visitors." /> : (
              <table>
                <thead><tr><th>Visitor</th><th>For (Room)</th><th>Date</th><th>Status</th></tr></thead>
                <tbody>
                  {visitors.map((v) => (
                    <tr key={v.id}><td>{v.visitor_name}</td><td>{v.student_name} ({v.room_no})</td><td>{v.visit_date}</td><td><Badge>{v.status}</Badge></td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'alerts' && (
        <div className="card">
          <h3>🚨 Emergency Alerts</h3>
          {alerts.length === 0 ? <EmptyState emoji="✅" text="No alerts." /> : (
            alerts.slice(0, 15).map((a) => (
              <div key={a.id} className="list-row">
                <b>{a.type}</b> — Room {a.room_no || '-'} <Badge variant={a.status === 'active' ? 'Critical' : 'resolved'}>{a.status}</Badge>
                <div className="muted" style={{ fontSize: 11 }}>{fmtDate(a.created_at)}</div>
              </div>
            ))
          )}
        </div>
      )}
    </Layout>
  );
}
