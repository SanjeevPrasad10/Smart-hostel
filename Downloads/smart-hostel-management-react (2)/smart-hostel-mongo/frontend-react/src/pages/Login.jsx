import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DASHBOARD_BY_ROLE = {
  student: '/student', warden: '/warden', worker: '/staff',
  electrician: '/staff', security: '/security', admin: '/admin',
};

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRoom, setRegRoom] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regErr, setRegErr] = useState('');

  if (user && localStorage.getItem('token')) {
    return <Navigate to={DASHBOARD_BY_ROLE[user.role] || '/'} replace />;
  }

  function fill(demoEmail) {
    setEmail(demoEmail);
    setPassword('pass123');
  }

  async function doLogin() {
    setErr('');
    try {
      const u = await login(email, password);
      navigate(DASHBOARD_BY_ROLE[u.role] || '/');
    } catch (e) {
      setErr(e.message);
    }
  }

  async function doRegister() {
    setRegErr('');
    if (!regName || !regEmail || !regPassword) return setRegErr('Name, email and password are required');
    if (regPassword.length < 6) return setRegErr('Password should be at least 6 characters');
    try {
      await register({ name: regName, email: regEmail, password: regPassword, role: 'student', room_no: regRoom, phone: regPhone });
      navigate('/student');
    } catch (e) {
      setRegErr(e.message);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <div className="mark">🏠</div>
          <h2>Smart Hostel</h2>
        </div>
        <p className="muted" style={{ marginBottom: 18 }}>AI-powered hostel management</p>

        <div className="tabs" style={{ marginBottom: 18 }}>
          <button className={`tab-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Login</button>
          <button className={`tab-btn ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>New Student? Register</button>
        </div>

        {mode === 'login' ? (
          <>
            {err && <div className="error-msg">{err}</div>}
            <div className="field">
              <label>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@hostel.com" />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="pass123"
                onKeyDown={(e) => e.key === 'Enter' && doLogin()} />
            </div>
            <button className="btn full" onClick={doLogin}>Login</button>

            <p className="muted" style={{ marginTop: 18 }}>Demo accounts (password: <b>pass123</b>):</p>
            <div className="role-list">
              {['student', 'warden', 'worker', 'electrician', 'security', 'admin'].map((r) => (
                <span key={r} className="role-chip" onClick={() => fill(`${r === 'admin' ? 'admin' : r}@hostel.com`)}>{r}</span>
              ))}
            </div>
          </>
        ) : (
          <>
            {regErr && <div className="error-msg">{regErr}</div>}
            <div className="field"><label>Full Name</label><input value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="e.g. Ananya Gupta" /></div>
            <div className="field"><label>Email</label><input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="you@hostel.com" /></div>
            <div className="field"><label>Password</label><input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Choose a password" /></div>
            <div className="field"><label>Room Number</label><input value={regRoom} onChange={(e) => setRegRoom(e.target.value)} placeholder="e.g. A-103" /></div>
            <div className="field"><label>Phone (optional)</label><input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="e.g. 9998887777" /></div>
            <button className="btn full" onClick={doRegister}>Create Student Account</button>
            <p className="muted" style={{ marginTop: 10 }}>This creates a <b>student</b> account. Staff/warden accounts are created by the admin.</p>
          </>
        )}
      </div>
    </div>
  );
}
