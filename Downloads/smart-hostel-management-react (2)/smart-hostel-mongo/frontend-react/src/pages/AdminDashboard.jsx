import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import EmptyState from '../components/EmptyState';
import client from '../api/client';

const NAV = [
  { key: 'overview', label: 'Overview', icon: '📊' },
  { key: 'categories', label: 'Complaint Categories', icon: '🏷️' },
  { key: 'laundry', label: 'Laundry Settings', icon: '🧺' },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');

  // ---- Overview ----
  const [stats, setStats] = useState(null);
  const loadStats = useCallback(async () => {
    const [complaints, alerts, students] = await Promise.all([
      client.get('/complaints'),
      client.get('/alerts'),
      client.get('/users/staff/student'),
    ]);
    setStats({
      totalComplaints: complaints.length,
      openComplaints: complaints.filter((c) => c.status === 'open').length,
      criticalComplaints: complaints.filter((c) => c.priority === 'Critical').length,
      activeAlerts: alerts.filter((a) => a.status === 'active').length,
      totalStudents: students.length,
    });
  }, []);

  // ---- Categories ----
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState({ name: '', assigned_role: 'worker', keywords: '' });
  const [catErr, setCatErr] = useState('');

  const loadCategories = useCallback(async () => setCategories(await client.get('/config/categories')), []);

  async function addCategory() {
    setCatErr('');
    if (!newCat.name.trim()) return setCatErr('Category name is required');
    try {
      await client.post('/config/categories', newCat);
      setNewCat({ name: '', assigned_role: 'worker', keywords: '' });
      loadCategories();
    } catch (e) {
      setCatErr(e.message);
    }
  }

  async function deleteCategory(id) {
    if (!confirm('Delete this category? Existing complaints already filed under it are unaffected.')) return;
    await client.delete(`/config/categories/${id}`);
    loadCategories();
  }

  async function updateCategoryRole(id, assigned_role) {
    await client.put(`/config/categories/${id}`, { assigned_role });
    loadCategories();
  }

  // ---- Laundry config ----
  const [laundryConfig, setLaundryConfig] = useState(null);
  const [newSlot, setNewSlot] = useState('');

  const loadLaundryConfig = useCallback(async () => setLaundryConfig(await client.get('/laundry/config')), []);

  async function saveLaundryConfig(update) {
    const data = await client.put('/laundry/config', update);
    setLaundryConfig(data);
  }

  function addSlot() {
    if (!newSlot.trim() || !laundryConfig) return;
    saveLaundryConfig({ slots: [...laundryConfig.slots, newSlot.trim()] });
    setNewSlot('');
  }
  function removeSlot(slot) {
    saveLaundryConfig({ slots: laundryConfig.slots.filter((s) => s !== slot) });
  }

  useEffect(() => {
    loadStats();
    loadCategories();
    loadLaundryConfig();
  }, [loadStats, loadCategories, loadLaundryConfig]);

  return (
    <Layout navItems={NAV} activeKey={tab} onNavChange={setTab} title="Admin Dashboard" subtitle="Configure hostel-wide settings — no code changes needed">
      {tab === 'overview' && (
        <div className="grid">
          {!stats ? <p className="muted">Loading...</p> : (
            <>
              <StatCard label="Total Students" value={stats.totalStudents} icon="🎓" />
              <StatCard label="Open Complaints" value={stats.openComplaints} icon="📋" />
              <StatCard label="Critical Complaints" value={stats.criticalComplaints} icon="🔥" />
              <StatCard label="Active Emergency Alerts" value={stats.activeAlerts} icon="🚨" />
            </>
          )}
        </div>
      )}

      {tab === 'categories' && (
        <div className="grid">
          <div className="card">
            <h3>Add New Category</h3>
            <p className="card-subtitle">
              This category becomes available to the AI classifier immediately — both the LLM prompt
              and the keyword fallback pick it up on the very next complaint, no redeploy needed.
            </p>
            {catErr && <div className="error-msg">{catErr}</div>}
            <div className="field"><label>Category Name</label><input value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="e.g. Internet Outage" /></div>
            <div className="field">
              <label>Routes To</label>
              <select value={newCat.assigned_role} onChange={(e) => setNewCat({ ...newCat, assigned_role: e.target.value })}>
                <option value="electrician">Electrician</option>
                <option value="worker">Worker</option>
                <option value="security">Security</option>
                <option value="warden">Warden</option>
              </select>
            </div>
            <div className="field">
              <label>Keywords (comma-separated, used by the fallback classifier)</label>
              <input value={newCat.keywords} onChange={(e) => setNewCat({ ...newCat, keywords: e.target.value })} placeholder="e.g. router, wifi down, no signal" />
            </div>
            <button className="btn accent" onClick={addCategory}>Add Category</button>
          </div>

          <div className="card">
            <h3>Existing Categories ({categories.length})</h3>
            {categories.length === 0 ? <EmptyState text="No categories yet." /> : (
              categories.map((c) => (
                <div key={c.id} className="category-row">
                  <span className="name">{c.name}</span>
                  <select value={c.assigned_role} onChange={(e) => updateCategoryRole(c.id, e.target.value)} style={{ width: 130 }}>
                    <option value="electrician">Electrician</option>
                    <option value="worker">Worker</option>
                    <option value="security">Security</option>
                    <option value="warden">Warden</option>
                  </select>
                  <button className="btn sm danger" onClick={() => deleteCategory(c.id)}>Delete</button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'laundry' && (
        <div className="grid">
          {!laundryConfig ? <p className="muted">Loading...</p> : (
            <>
              <div className="card">
                <h3>Machines & Limits</h3>
                <p className="card-subtitle">Change these and every student's booking screen updates instantly — no code change.</p>
                <div className="field">
                  <label>Number of Washing Machines</label>
                  <input type="number" min="1" value={laundryConfig.machines}
                    onChange={(e) => setLaundryConfig({ ...laundryConfig, machines: Number(e.target.value) })}
                    onBlur={(e) => saveLaundryConfig({ machines: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Weekly Booking Limit per Student</label>
                  <input type="number" min="1" value={laundryConfig.weekly_limit_per_student}
                    onChange={(e) => setLaundryConfig({ ...laundryConfig, weekly_limit_per_student: Number(e.target.value) })}
                    onBlur={(e) => saveLaundryConfig({ weekly_limit_per_student: Number(e.target.value) })} />
                </div>
              </div>
              <div className="card">
                <h3>Time Slots</h3>
                {laundryConfig.slots.map((s) => (
                  <div key={s} className="category-row">
                    <span className="name" style={{ fontWeight: 500 }}>{s}</span>
                    <button className="btn sm danger" onClick={() => removeSlot(s)}>Remove</button>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <input value={newSlot} onChange={(e) => setNewSlot(e.target.value)} placeholder="e.g. 21:00-22:00" style={{ flex: 1, padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                  <button className="btn sm accent" onClick={addSlot}>Add Slot</button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </Layout>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <div className="card">
      <div style={{ fontSize: 26 }}>{icon}</div>
      <div style={{ fontSize: 28, fontFamily: 'var(--font-heading)', fontWeight: 700, margin: '6px 0 2px' }}>{value}</div>
      <div className="muted">{label}</div>
    </div>
  );
}
