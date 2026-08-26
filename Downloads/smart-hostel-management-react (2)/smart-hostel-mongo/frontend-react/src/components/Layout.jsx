import { useAuth } from '../context/AuthContext';

// navItems: [{ key, label, icon }] -- data-driven per role, passed in by
// each dashboard page rather than hardcoded here, so Layout stays reusable
// across all five roles.
export default function Layout({ navItems, activeKey, onNavChange, title, subtitle, children }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="mark">🏠</div>
          <div>
            <div className="name">Smart Hostel</div>
            <div className="role">{user?.role}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.key}
              className={`sidebar-link ${activeKey === item.key ? 'active' : ''}`}
              onClick={() => onNavChange(item.key)}
            >
              <span className="icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-logout" onClick={logout}>Logout</button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            {subtitle && <div className="subtitle">{subtitle}</div>}
          </div>
          <div className="muted">{user?.name}{user?.room_no ? ` · Room ${user.room_no}` : ''}</div>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
