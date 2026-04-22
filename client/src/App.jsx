import { useState, useEffect } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'

import ProtectedRoute from './components/ProtectedRoute'
import { logout, getCurrentUser } from './services/auth'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/Login.jsx'
import Home from './pages/Home.jsx'
import Register from './pages/Register.jsx'
import OAuthCallback from './pages/OAuthCallback.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ServiceSelection from './pages/ServiceSelection.jsx'
import DepartmentSelection from './pages/DepartmentSelection.jsx'
import ServiceListSelection from './pages/ServiceListSelection.jsx'
import ServiceDetails from './pages/ServiceDetails.jsx'
import GenerateTokenPrompt from './pages/GenerateTokenPrompt.jsx'
import LiveQueue from './pages/LiveQueue.jsx'
import StaffDashboard from './pages/StaffDashboard.jsx'
import PublicDisplay from './pages/PublicDisplay.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import Profile from './pages/Profile.jsx'
import VerifyEmail from './pages/VerifyEmail.jsx'
import GlobalTokenTracker from './components/GlobalTokenTracker'
import CheckInKiosk from './pages/CheckInKiosk.jsx'

function App() {
  const navigate = useNavigate();

  // --- Session Protection & Cross-Tab Sync ---



  return (
    <div className="app-container">
      <Routes>

        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route
          path="/select-organization"
          element={
            <ProtectedRoute allowedRole="User">
              <ServiceSelection />
            </ProtectedRoute>
          }
        />
        <Route
          path="/select-department"
          element={
            <ProtectedRoute allowedRole="User">
              <DepartmentSelection />
            </ProtectedRoute>
          }
        />
        <Route
          path="/select-service"
          element={
            <ProtectedRoute allowedRole="User">
              <ServiceListSelection />
            </ProtectedRoute>
          }
        />
        <Route
          path="/generate-token"
          element={
            <ProtectedRoute allowedRole="User">
              <GenerateTokenPrompt />
            </ProtectedRoute>
          }
        />
        <Route path="/oauth/callback" element={<OAuthCallback />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRole="User">
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRole="User">
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/token/:id"
          element={
            <ProtectedRoute>
              <ServiceDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/service/:id"
          element={
            <ProtectedRoute>
              <ServiceDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/generate"
          element={
            <ProtectedRoute>
              <GenerateTokenPrompt />
            </ProtectedRoute>
          }
        />
        <Route
          path="/live-queue"
          element={<LiveQueue />}
        />
        <Route
          path="/queue/:id"
          element={<LiveQueue />}
        />
        <Route
          path="/display"
          element={<PublicDisplay />}
        />
        <Route
          path="/staff/dashboard"
          element={
            <ProtectedRoute allowedRole="Staff">
              <StaffDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kiosk"
          element={
            <ProtectedRoute allowedRole="Staff">
              <CheckInKiosk />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRole="Admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  )
}

export default App
