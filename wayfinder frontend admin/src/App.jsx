import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout'
import Dashboard from './pages/Dashboard/Dashboard'
import Buildings from './pages/Buildings/Buildings'
import Locations from './pages/Locations/Locations'
import RoutesPage from './pages/Routes/RoutesPage'
import QRCodes from './pages/QRCodes/QRCodes'
import Landmarks from './pages/Landmarks/Landmarks'
import Reports from './pages/Reports/Reports'
import GraphEditor from './pages/GraphEditor/GraphEditor'
import RouteTesting from './pages/RouteTesting/RouteTesting'
import FeedbackDashboard from './pages/Feedback/FeedbackDashboard'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="buildings" element={<Buildings />} />
          <Route path="locations" element={<Locations />} />
          <Route path="routes" element={<RoutesPage />} />
          <Route path="qr-codes" element={<QRCodes />} />
          <Route path="landmarks" element={<Landmarks />} />
          <Route path="feedback" element={<FeedbackDashboard />} />
          <Route path="reports" element={<Reports />} />
          <Route path="graph-editor" element={<GraphEditor />} />
          <Route path="route-testing" element={<RouteTesting />} />
          <Route path="settings" element={<PlaceholderPage title="Settings" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

function PlaceholderPage({ title }) {
  return (
    <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
      <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>{title}</h2>
      <p>This page is coming soon.</p>
    </div>
  )
}
