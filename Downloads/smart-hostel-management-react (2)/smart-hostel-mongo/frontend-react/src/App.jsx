import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import WardenDashboard from './pages/WardenDashboard';
import StaffDashboard from './pages/StaffDashboard';
import SecurityDashboard from './pages/SecurityDashboard';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>} />
      <Route path="/warden" element={<ProtectedRoute allowedRoles={['warden', 'admin']}><WardenDashboard /></ProtectedRoute>} />
      <Route path="/staff" element={<ProtectedRoute allowedRoles={['worker', 'electrician']}><StaffDashboard /></ProtectedRoute>} />
      <Route path="/security" element={<ProtectedRoute allowedRoles={['security']}><SecurityDashboard /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="*" element={<Login />} />
    </Routes>
  );
}
