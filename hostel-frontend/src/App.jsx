import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth.jsx'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import StudentsPage from './pages/StudentsPage'
import RoomsPage from './pages/RoomsPage'
import AllocationsPage from './pages/AllocationsPage'
import ComplaintsPage from './pages/ComplaintsPage'
import StaffPage from './pages/StaffPage'
import StudentPortal from './pages/StudentPortal'
import StaffPortal from './pages/StaffPortal'

function ProtectedRoute({ children, adminOnly = false }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/portal" replace />
  return children
}

function RoleRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/dashboard" replace />
  if (user.role === 'staff') return <Navigate to="/staff-portal" replace />
  return <Navigate to="/portal" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<RoleRedirect />} />
        <Route path="/" element={<ProtectedRoute adminOnly><Layout /></ProtectedRoute>}>
          <Route path="dashboard"   element={<DashboardPage />} />
          <Route path="students"    element={<StudentsPage />} />
          <Route path="rooms"       element={<RoomsPage />} />
          <Route path="allocations" element={<AllocationsPage />} />
          <Route path="complaints"  element={<ComplaintsPage />} />
          <Route path="staff"       element={<StaffPage />} />
        </Route>
        <Route path="/portal" element={<ProtectedRoute><StudentPortal /></ProtectedRoute>} />
        <Route path="/staff-portal" element={<ProtectedRoute><StaffPortal /></ProtectedRoute>} />
      </Routes>
    </AuthProvider>
  )
}
