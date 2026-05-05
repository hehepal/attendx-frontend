import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider }         from './context/ToastContext';
import { ThemeProvider }         from './context/ThemeContext';
import Login             from './pages/Login';
import TeacherDashboard  from './pages/TeacherDashboard';
import StudentDashboard  from './pages/StudentDashboard';
import AdminDashboard    from './pages/AdminDashboard';
import ScanPage          from './pages/ScanPage';
import ProjectorMode     from './pages/ProjectorMode';
import AnalyticsPage     from './pages/AnalyticsPage';
import EnrollByCode      from './pages/EnrollByCode';

const RoleRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
  if (user.role === 'student') return <Navigate to="/student" replace />;
  if (user.role === 'admin')   return <Navigate to="/admin"   replace />;
  return <Navigate to="/login" replace />;
};

const Protected = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', flexDirection:'column', gap:12 }}>
      <div style={{ width:40, height:40, border:'3px solid var(--primary)', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />

              <Route path="/teacher" element={
                <Protected roles={['teacher']}>
                  <TeacherDashboard />
                </Protected>
              } />

              <Route path="/student" element={
                <Protected roles={['student']}>
                  <StudentDashboard />
                </Protected>
              } />

              <Route path="/student/scan" element={
                <Protected roles={['student']}>
                  <ScanPage />
                </Protected>
              } />

              <Route path="/student/enroll" element={
                <Protected roles={['student']}>
                  <EnrollByCode />
                </Protected>
              } />

              <Route path="/analytics" element={
                <Protected roles={['teacher', 'admin']}>
                  <AnalyticsPage />
                </Protected>
              } />

              <Route path="/projector/:sessionId" element={
                <Protected roles={['teacher', 'admin']}>
                  <ProjectorMode />
                </Protected>
              } />

              <Route path="/admin" element={
                <Protected roles={['admin']}>
                  <AdminDashboard />
                </Protected>
              } />

              <Route path="/"   element={<RoleRedirect />} />
              <Route path="*"   element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
