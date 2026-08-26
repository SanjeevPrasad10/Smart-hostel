import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { fmtDate } from '../utils';

const NAV = [{ key: 'complaints', label: 'My Complaints', icon: '📋' }];

export default function StaffDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);

  const loadComplaints = useCallback(async () => setComplaints(await client.get('/complaints')), []);
  useSocketEvent('complaint:new', loadComplaints);
  useSocketEvent('complaint:update', loadComplaints);
  useEffect(() => { loadComplaints(); }, [loadComplaints]);

  async function updateStatus(id, status) {
    await client.patch(`/complaints/${id}/status`, { status, note: `Updated by ${user.name}` });
    loadComplaints();
  }

  return (
    <Layout navItems={NAV} activeKey="complaints" onNavChange={() => {}}
      title={`${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard`}
      subtitle="Complaints routed here automatically by the AI classifier">
      <div className="card">
        <h3>My Assigned Complaints</h3>
        <p className="card-subtitle">These were routed here automatically based on category.</p>
        {complaints.length === 0 ? <EmptyState emoji="✅" text="No complaints assigned to you right now." /> : (
          complaints.map((c) => (
            <div key={c.id} className="list-row">
              <div>{c.description}</div>
              <div style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <Badge>{c.priority}</Badge>
                <Badge>{c.status}</Badge>
                <span className="muted">{c.category}</span>
              </div>
              <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{fmtDate(c.created_at)}</div>
              <div style={{ marginTop: 8 }}>
                {c.status === 'open' && <button className="btn sm" onClick={() => updateStatus(c.id, 'in_progress')}>Start Work</button>}
                {c.status === 'in_progress' && <button className="btn sm" onClick={() => updateStatus(c.id, 'resolved')}>Mark Resolved</button>}
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}
