import React, { type ReactElement, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.js';
import { ProtectedRoute } from './routes/ProtectedRoute.js';
import { GuestRoute } from './routes/GuestRoute.js';
import { useAuth } from './hooks/useAuth.js';

// Eagerly loaded pages
import { LoginPage } from './pages/auth/LoginPage.js';
import { RegisterPage } from './pages/auth/RegisterPage.js';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.js';
import { DashboardPage } from './pages/dashboard/DashboardPage.js';
import { ProfilePage } from './pages/profile/ProfilePage.js';
import { DoctorDirectory } from './pages/doctors/DoctorDirectory.js';
import { DoctorProfilePage } from './pages/doctors/DoctorProfile.js';
import { DoctorDashboard } from './pages/doctors/DoctorDashboard.js';
import { AvailabilityPage } from './pages/doctors/AvailabilityPage.js';
import { PrescriptionsPage } from './pages/prescriptions/PrescriptionsPage.js';
import { UserManager } from './pages/admin/UserManager.js';
import { AuditLogs } from './pages/admin/AuditLogs.js';

// Lazy-loaded appointment & admin pages
const BookingPage        = lazy(() => import('./pages/appointments/BookingPage.js'));
const AppointmentsPage   = lazy(() => import('./pages/appointments/AppointmentsPage.js'));
const DoctorAppointments = lazy(() => import('./pages/doctor/DoctorAppointments.js'));
const AdminAppointments  = lazy(() => import('./pages/admin/AdminAppointments.js'));
const AnalyticsPage      = lazy(() => import('./pages/admin/Analytics.js'));

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-64">
    <div className="animate-spin rounded-full h-8 w-8 border-4 border-brand-500 border-t-transparent" />
  </div>
);

// Helper component to redirect root `/` based on auth status
const HomeRedirect: React.FC = () => {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
};

export const App = (): ReactElement => {
  return (
    <AuthProvider>
      <Routes>
        {/* Public / Guest Routes */}
        <Route path="/login"   element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />

        {/* Dashboard & Profile */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/profile"   element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

        {/* Doctor Directory */}
        <Route path="/doctors"     element={<ProtectedRoute><DoctorDirectory /></ProtectedRoute>} />
        <Route path="/doctors/:id" element={<ProtectedRoute><DoctorProfilePage /></ProtectedRoute>} />

        {/* Booking (Patient) */}
        <Route
          path="/book/:doctorId"
          element={
            <ProtectedRoute allowedRoles={['PATIENT']}>
              <Suspense fallback={<PageLoader />}>
                <BookingPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/appointments"
          element={
            <ProtectedRoute allowedRoles={['PATIENT']}>
              <Suspense fallback={<PageLoader />}>
                <AppointmentsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Doctor Routes */}
        <Route path="/doctor/dashboard"    element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorDashboard /></ProtectedRoute>} />
        <Route path="/doctor/availability" element={<ProtectedRoute allowedRoles={['DOCTOR']}><AvailabilityPage /></ProtectedRoute>} />
        <Route
          path="/doctor/appointments"
          element={
            <ProtectedRoute allowedRoles={['DOCTOR']}>
              <Suspense fallback={<PageLoader />}>
                <DoctorAppointments />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/appointments"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoader />}>
                <AdminAppointments />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoader />}>
                <AnalyticsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route path="/prescriptions" element={<ProtectedRoute allowedRoles={['PATIENT', 'DOCTOR']}><PrescriptionsPage /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><UserManager /></ProtectedRoute>} />
        <Route path="/audit-logs" element={<ProtectedRoute allowedRoles={['ADMIN']}><AuditLogs /></ProtectedRoute>} />

        {/* Root Redirect */}
        <Route path="/" element={<HomeRedirect />} />

        {/* 404 */}
        <Route
          path="*"
          element={
            <div className="flex min-h-dvh items-center justify-center bg-slate-50">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-slate-800">404</h2>
                <p className="text-slate-500 mt-2">Page not found</p>
                <Link to="/" className="mt-4 inline-block text-brand-600 hover:text-brand-500 font-semibold">
                  Back to Home
                </Link>
              </div>
            </div>
          }
        />
      </Routes>
    </AuthProvider>
  );
};
export default App;
