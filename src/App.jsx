import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/layout/ProtectedRoute';
import { AppLoadingScreen } from './components/layout/AppLoadingScreen';
import { ROLES } from './lib/permissions';
import { isSupabaseConfigured } from './lib/supabase';

// Layouts (kept eager so shells render cleanly)
import { MainLayout } from './components/layout/MainLayout';
import { AuthLayout } from './components/layout/AuthLayout';

// Lazy-loaded Public Pages
const Landing = lazy(() => import('./pages/public/Landing').then((m) => ({ default: m.Landing })));
const Doctors = lazy(() => import('./pages/public/Doctors').then((m) => ({ default: m.Doctors })));
const Contact = lazy(() => import('./pages/public/Contact').then((m) => ({ default: m.Contact })));
const AboutUs = lazy(() => import('./pages/public/AboutUs').then((m) => ({ default: m.AboutUs })));
const NotFound = lazy(() => import('./pages/public/NotFound').then((m) => ({ default: m.NotFound })));

// Lazy-loaded Auth Pages
const Login = lazy(() => import('./pages/auth/Login').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('./pages/auth/Register').then((m) => ({ default: m.Register })));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword').then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword').then((m) => ({ default: m.ResetPassword })));
const AuthCallback = lazy(() => import('./pages/auth/AuthCallback').then((m) => ({ default: m.AuthCallback })));

// Lazy-loaded Patient Pages
const PatientDashboard = lazy(() => import('./pages/patient/Dashboard').then((m) => ({ default: m.PatientDashboard })));
const MedicalHistory = lazy(() => import('./pages/patient/MedicalHistory').then((m) => ({ default: m.MedicalHistory })));
const PatientPrescriptions = lazy(() => import('./pages/patient/Prescriptions').then((m) => ({ default: m.PatientPrescriptions })));
const PatientDiagnosticReports = lazy(() => import('./pages/patient/DiagnosticReports').then((m) => ({ default: m.PatientDiagnosticReports })));
const PatientHospitalRecords = lazy(() => import('./pages/patient/HospitalRecords').then((m) => ({ default: m.PatientHospitalRecords })));
const PatientProviders = lazy(() => import('./pages/patient/Providers').then((m) => ({ default: m.PatientProviders })));
const PatientAppointments = lazy(() => import('./pages/patient/Appointments').then((m) => ({ default: m.PatientAppointments })));
const PatientAiAssistant = lazy(() => import('./pages/patient/AiAssistant').then((m) => ({ default: m.PatientAiAssistant })));
const PatientProfile = lazy(() => import('./pages/patient/Profile').then((m) => ({ default: m.PatientProfile })));

// Lazy-loaded Doctor Pages
const DoctorDashboard = lazy(() => import('./pages/doctor/Dashboard').then((m) => ({ default: m.DoctorDashboard })));
const DoctorPatients = lazy(() => import('./pages/doctor/Patients').then((m) => ({ default: m.DoctorPatients })));
const DoctorPatientDetail = lazy(() => import('./pages/doctor/PatientDetail').then((m) => ({ default: m.DoctorPatientDetail })));
const DoctorPrescriptions = lazy(() => import('./pages/doctor/Prescriptions').then((m) => ({ default: m.DoctorPrescriptions })));
const DoctorNewPrescription = lazy(() => import('./pages/doctor/NewPrescription').then((m) => ({ default: m.DoctorNewPrescription })));
const DoctorReports = lazy(() => import('./pages/doctor/Reports').then((m) => ({ default: m.DoctorReports })));
const DoctorProfile = lazy(() => import('./pages/doctor/Profile').then((m) => ({ default: m.DoctorProfile })));

// Lazy-loaded Diagnostics Pages
const DiagnosticsDashboard = lazy(() => import('./pages/diagnostics/Dashboard').then((m) => ({ default: m.DiagnosticsDashboard })));
const DiagnosticsPatients = lazy(() => import('./pages/diagnostics/Patients').then((m) => ({ default: m.DiagnosticsPatients })));
const DiagnosticsReports = lazy(() => import('./pages/diagnostics/Reports').then((m) => ({ default: m.DiagnosticsReports })));
const DiagnosticsNewReport = lazy(() => import('./pages/diagnostics/NewReport').then((m) => ({ default: m.DiagnosticsNewReport })));
const DiagnosticsProfile = lazy(() => import('./pages/diagnostics/Profile').then((m) => ({ default: m.DiagnosticsProfile })));

// Lazy-loaded Hospital Pages
const HospitalDashboard = lazy(() => import('./pages/hospital/Dashboard').then((m) => ({ default: m.HospitalDashboard })));
const HospitalPatients = lazy(() => import('./pages/hospital/Patients').then((m) => ({ default: m.HospitalPatients })));
const HospitalPatientDetail = lazy(() => import('./pages/hospital/PatientDetail').then((m) => ({ default: m.HospitalPatientDetail })));
const HospitalVisits = lazy(() => import('./pages/hospital/Visits').then((m) => ({ default: m.HospitalVisits })));
const HospitalNewVisit = lazy(() => import('./pages/hospital/NewVisit').then((m) => ({ default: m.HospitalNewVisit })));
const HospitalPrescriptions = lazy(() => import('./pages/hospital/Prescriptions').then((m) => ({ default: m.HospitalPrescriptions })));
const HospitalNewPrescription = lazy(() => import('./pages/hospital/NewPrescription').then((m) => ({ default: m.HospitalNewPrescription })));
const HospitalProfile = lazy(() => import('./pages/hospital/Profile').then((m) => ({ default: m.HospitalProfile })));

function RedirectWithSearch({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function MissingConfigScreen() {
  return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--bg-app)' }}>
      <div className="card" style={{ maxWidth: 480, width: '100%', padding: 32 }}>
        <h1 className="h2" style={{ marginBottom: 10 }}>Supabase Configuration Required</h1>
        <p className="body-sm text-muted" style={{ lineHeight: 1.6, marginBottom: 16 }}>
          Create a <code>.env</code> file in the <code>ehealth/</code> project root containing{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, then restart the dev server.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <ThemeProvider>
        <LanguageProvider>
          <MissingConfigScreen />
        </LanguageProvider>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <AuthProvider>
            <ToastProvider>
              <Suspense fallback={<AppLoadingScreen message="Loading view…" />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Landing />} />
                  <Route path="/doctors" element={<Doctors />} />
                  <Route path="/about" element={<AboutUs />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />

                  {/* Public-Only Auth Routes */}
                  <Route element={<PublicOnlyRoute><AuthLayout /></PublicOnlyRoute>}>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                  </Route>

                  {/* Password Recovery Route (allows active recovery session) */}
                  <Route element={<AuthLayout />}>
                    <Route path="/reset-password" element={<ResetPassword />} />
                  </Route>

                  {/* Patient Portal */}
                  <Route
                    path="/patient"
                    element={
                      <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
                        <MainLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<PatientDashboard />} />
                    <Route path="history" element={<MedicalHistory />} />
                    <Route path="prescriptions" element={<PatientPrescriptions />} />
                    <Route path="reports" element={<PatientDiagnosticReports />} />
                    <Route path="hospital-records" element={<PatientHospitalRecords />} />
                    <Route path="providers" element={<PatientProviders />} />
                    <Route path="appointments" element={<PatientAppointments />} />
                    <Route path="ai-assistant" element={<PatientAiAssistant />} />
                    <Route path="profile" element={<PatientProfile />} />
                  </Route>

                  {/* Doctor Portal */}
                  <Route
                    path="/doctor"
                    element={
                      <ProtectedRoute allowedRoles={[ROLES.DOCTOR]}>
                        <MainLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<DoctorDashboard />} />
                    <Route path="patients" element={<DoctorPatients />} />
                    <Route path="patients/:id" element={<DoctorPatientDetail />} />
                    <Route path="prescriptions" element={<DoctorPrescriptions />} />
                    <Route path="prescriptions/new" element={<DoctorNewPrescription />} />
                    <Route path="reports" element={<DoctorReports />} />
                    <Route path="profile" element={<DoctorProfile />} />
                  </Route>

                  {/* Diagnostics Portal */}
                  <Route
                    path="/diagnostics"
                    element={
                      <ProtectedRoute allowedRoles={[ROLES.DIAGNOSTICS]}>
                        <MainLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<DiagnosticsDashboard />} />
                    <Route path="patients" element={<DiagnosticsPatients />} />
                    <Route path="reports" element={<DiagnosticsReports />} />
                    <Route path="reports/new" element={<DiagnosticsNewReport />} />
                    <Route path="upload-report" element={<RedirectWithSearch to="/diagnostics/reports/new" />} />
                    <Route path="profile" element={<DiagnosticsProfile />} />
                  </Route>

                  {/* Hospital Portal */}
                  <Route
                    path="/hospital"
                    element={
                      <ProtectedRoute allowedRoles={[ROLES.HOSPITAL]}>
                        <MainLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<HospitalDashboard />} />
                    <Route path="patients" element={<HospitalPatients />} />
                    <Route path="patients/:id" element={<HospitalPatientDetail />} />
                    <Route path="visits" element={<HospitalVisits />} />
                    <Route path="visits/new" element={<HospitalNewVisit />} />
                    <Route path="prescriptions" element={<HospitalPrescriptions />} />
                    <Route path="prescriptions/new" element={<HospitalNewPrescription />} />
                    <Route path="profile" element={<HospitalProfile />} />
                  </Route>

                  {/* 404 Not Found */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </ToastProvider>
          </AuthProvider>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}
