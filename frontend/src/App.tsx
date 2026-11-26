import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicLayout } from './layouts/PublicLayout'
import { AppLayout } from './layouts/AppLayout'
import { LandingPage } from './pages/public/LandingPage'
import { LoginPage } from './pages/public/LoginPage'
import { RegisterPage } from './pages/public/RegisterPage'
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/public/ResetPasswordPage'
import { DashboardPage } from './pages/app/DashboardPage'
import { ApplicationsPage } from './pages/app/ApplicationsPage'
import { ApplicationFormPage } from './pages/app/ApplicationFormPage'
import { ApplicationDetailsPage } from './pages/app/ApplicationDetailsPage'
import { ResumeManagerPage } from './pages/app/ResumeManagerPage'
import { ResumeAnalyzerPage } from './pages/app/ResumeAnalyzerPage'
import { InterviewPage } from './pages/app/InterviewPage'
import { JobAnalyzerPage } from './pages/app/JobAnalyzerPage'
import { ProfilePage } from './pages/app/ProfilePage'
import { SettingsPage } from './pages/app/SettingsPage'
import { NotificationsPage } from './pages/app/NotificationsPage'
import { NotFoundPage } from './pages/NotFoundPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="app" element={<AppLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="applications" element={<ApplicationsPage />} />
              <Route path="applications/new" element={<ApplicationFormPage />} />
              <Route path="applications/:id" element={<ApplicationDetailsPage />} />
              <Route path="applications/:id/edit" element={<ApplicationFormPage />} />
              <Route path="resumes" element={<ResumeManagerPage />} />
              <Route path="resume-analyzer" element={<ResumeAnalyzerPage />} />
              <Route path="interview" element={<InterviewPage />} />
              <Route path="job-analyzer" element={<JobAnalyzerPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
