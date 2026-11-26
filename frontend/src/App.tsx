import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicLayout } from './layouts/PublicLayout'
import { AppLayout } from './layouts/AppLayout'
import { LoadingState } from './components/Ui'

const LandingPage = lazy(() => import('./pages/public/LandingPage').then((module) => ({ default: module.LandingPage })))
const LoginPage = lazy(() => import('./pages/public/LoginPage').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('./pages/public/RegisterPage').then((module) => ({ default: module.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('./pages/public/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('./pages/public/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })))
const DashboardPage = lazy(() => import('./pages/app/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const ApplicationsPage = lazy(() => import('./pages/app/ApplicationsPage').then((module) => ({ default: module.ApplicationsPage })))
const ApplicationFormPage = lazy(() => import('./pages/app/ApplicationFormPage').then((module) => ({ default: module.ApplicationFormPage })))
const ApplicationDetailsPage = lazy(() => import('./pages/app/ApplicationDetailsPage').then((module) => ({ default: module.ApplicationDetailsPage })))
const ResumeManagerPage = lazy(() => import('./pages/app/ResumeManagerPage').then((module) => ({ default: module.ResumeManagerPage })))
const ResumeAnalyzerPage = lazy(() => import('./pages/app/ResumeAnalyzerPage').then((module) => ({ default: module.ResumeAnalyzerPage })))
const InterviewPage = lazy(() => import('./pages/app/InterviewPage').then((module) => ({ default: module.InterviewPage })))
const JobAnalyzerPage = lazy(() => import('./pages/app/JobAnalyzerPage').then((module) => ({ default: module.JobAnalyzerPage })))
const ProfilePage = lazy(() => import('./pages/app/ProfilePage').then((module) => ({ default: module.ProfilePage })))
const SettingsPage = lazy(() => import('./pages/app/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const NotificationsPage = lazy(() => import('./pages/app/NotificationsPage').then((module) => ({ default: module.NotificationsPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<LoadingState />}>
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
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}
