import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './modules/accounts/context/AuthContext';
import Navbar from './shared/components/Navbar';
import ProtectedRoute from './shared/components/ProtectedRoute';
import AuthModal from './modules/accounts/components/AuthModal';
import HomePage from './modules/doctors/pages/HomePage';
import DoctorsListPage from './modules/doctors/pages/DoctorsListPage';
import DoctorDetailPage from './modules/doctors/pages/DoctorDetailPage';
import MockGatewayPage from './modules/payments/pages/MockGatewayPage';
import PatientDashboardPage from './modules/appointments/pages/PatientDashboardPage';
import DoctorPanelPage from './modules/appointments/pages/DoctorPanelPage';
import NotFoundPage from './shared/pages/NotFoundPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <AuthModal />
          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/doctors" element={<DoctorsListPage />} />
              <Route path="/doctors/:id" element={<DoctorDetailPage />} />

              {/* Protected Patient & Payment Routes */}
              <Route
                path="/payment/gateway/:authority"
                element={
                  <ProtectedRoute>
                    <MockGatewayPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <PatientDashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Doctor Route */}
              <Route
                path="/doctor-panel"
                element={
                  <ProtectedRoute requiredRole="DOCTOR">
                    <DoctorPanelPage />
                  </ProtectedRoute>
                }
              />

              {/* 404 Not Found Route */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;