import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import './i18n/i18n';
import './index.css';

// Pages
import LanguageSelection from './pages/LanguageSelection';
import Login from './pages/Login';
import Register from './pages/Register';
import DoctorCreateProfile from './pages/doctor/CreateProfile';
import DoctorDashboard from './pages/doctor/Dashboard';
import DoctorAppointments from './pages/doctor/Appointments';
import DoctorAnnouncements from './pages/doctor/Announcements';
import DoctorProfile from './pages/doctor/Profile';
import DoctorAppointmentHistory from './pages/doctor/AppointmentHistory';
import DoctorPatientRecords from './pages/doctor/PatientRecords';
import DoctorWalkinRecords from './pages/doctor/PatientRecords';
import DoctorChat from './pages/doctor/Chat';
import PatientDashboard from './pages/patient/Dashboard';
import PatientRecords from './pages/patient/Records';
import PatientChat from './pages/patient/Chat';
import PatientProfile from './pages/patient/Profile';
import PatientCheckout from './pages/patient/Checkout';
import PatientConnectDoctor from './pages/patient/ConnectDoctor';
import PatientAppointmentHistory from './pages/patient/AppointmentHistory';
import AdminPanel from './pages/AdminPanel';
import VideoCall from './pages/VideoCall';

// Layouts
import DoctorLayout from './layouts/DoctorLayout';
import PatientLayout from './layouts/PatientLayout';

// Loading spinner
const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)]">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--color-primary)]"></div>
  </div>
);

// Protected route wrapper
const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, userProfile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" />;
  if (requiredRole && userProfile?.role !== requiredRole) {
    return <Navigate to={userProfile?.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard'} />;
  }
  return children;
};

// Doctor route with profile check
const DoctorRoute = ({ children }) => {
  const { userProfile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (userProfile?.role !== 'doctor') return <Navigate to="/login" />;
  if (!userProfile?.profileCompleted && !userProfile?.profile?.profileCompleted) {
    return <Navigate to="/doctor/create-profile" />;
  }
  return <DoctorLayout>{children}</DoctorLayout>;
};

// Patient route with connection check
const PatientRoute = ({ children }) => {
  const { userProfile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (userProfile?.role !== 'patient') return <Navigate to="/login" />;
  return <PatientLayout>{children}</PatientLayout>;
};

const AppRoutes = () => {
  const { user, userProfile, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LanguageSelection />} />
      <Route path="/login" element={user ? (
        userProfile?.role === 'doctor'
          ? <Navigate to={userProfile?.profileCompleted || userProfile?.profile?.profileCompleted ? '/doctor/dashboard' : '/doctor/create-profile'} />
          : <Navigate to="/patient/dashboard" />
      ) : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/patient/dashboard" /> : <Register />} />

      {/* Doctor routes */}
      <Route path="/doctor/create-profile" element={
        <ProtectedRoute requiredRole="doctor">
          <DoctorCreateProfile />
        </ProtectedRoute>
      } />
      <Route path="/doctor/dashboard" element={<DoctorRoute><DoctorDashboard /></DoctorRoute>} />
      <Route path="/doctor/appointments" element={<DoctorRoute><DoctorAppointments /></DoctorRoute>} />
      <Route path="/doctor/announcements" element={<DoctorRoute><DoctorAnnouncements /></DoctorRoute>} />
      <Route path="/doctor/profile" element={<DoctorRoute><DoctorProfile /></DoctorRoute>} />
      <Route path="/doctor/chat" element={<DoctorRoute><DoctorChat /></DoctorRoute>} />
      <Route path="/doctor/appointments/history" element={<DoctorRoute><DoctorAppointmentHistory /></DoctorRoute>} />
      <Route path="/doctor/patient/:patientId/records" element={<DoctorRoute><DoctorPatientRecords /></DoctorRoute>} />
      <Route path="/doctor/walkin/:walkinName/records" element={<DoctorRoute><DoctorPatientRecords /></DoctorRoute>} />

      {/* Patient routes */}
      <Route path="/patient/connect-doctor" element={
        <ProtectedRoute requiredRole="patient">
          <PatientConnectDoctor />
        </ProtectedRoute>
      } />
      <Route path="/patient/dashboard" element={<PatientRoute><PatientDashboard /></PatientRoute>} />
      <Route path="/patient/records" element={<PatientRoute><PatientRecords /></PatientRoute>} />
      <Route path="/patient/chat" element={<PatientRoute><PatientChat /></PatientRoute>} />
      <Route path="/patient/profile" element={<PatientRoute skipConnectionCheck><PatientProfile /></PatientRoute>} />
      <Route path="/patient/checkout" element={<PatientRoute><PatientCheckout /></PatientRoute>} />
      <Route path="/patient/appointments/history" element={<PatientRoute><PatientAppointmentHistory /></PatientRoute>} />

      {/* Video call room */}
      <Route path="/video-call/:roomId" element={
        <ProtectedRoute>
          <VideoCall />
        </ProtectedRoute>
      } />

      {/* Connect via invite link */}
      <Route path="/connect" element={<Navigate to="/patient/connect-doctor" />} />

      {/* Hidden admin panel — access gated by secret key */}
      <Route path="/admin-x7k9m2" element={<AdminPanel />} />

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
