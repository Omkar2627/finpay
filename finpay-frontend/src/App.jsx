
import { Routes, Route, Navigate } from 'react-router-dom'

import LoginPage from './pages/LoginPage.jsx'
import RegistrationPage from './pages/RegistrationPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import WalletPage from './pages/WalletPage.jsx'
import MerchantPage from './pages/MerchantPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import ProtectedRoute from './pages/ProtectedRoute.jsx'

import './App.css'

function App() {
  return (
    <Routes>

      {/* Public routes */}

      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route
        path="/login"
        element={<LoginPage />}
      />

      <Route
        path="/register"
        element={<RegistrationPage />}
      />

      {/* USER routes */}

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['USER']}>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/wallet"
        element={
          <ProtectedRoute allowedRoles={['USER']}>
            <WalletPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/merchant"
        element={
          <ProtectedRoute allowedRoles={['USER']}>
            <MerchantPage />
          </ProtectedRoute>
        }
      />

      {/* Common routes */}

      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={['USER', 'ADMIN']}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* ADMIN routes */}

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminPage />
          </ProtectedRoute>
        }
      />

      {/* Unauthorized page */}

      <Route
        path="/unauthorized"
        element={
          <div>
            <h1>403 - Access Denied</h1>
            <p>
              You do not have permission to access this page.
            </p>
          </div>
        }
      />

      <Route
        path="*"
        element={<h2>404 - Page Not Found</h2>}
      />

    </Routes>
  )
}

export default App
