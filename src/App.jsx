import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './UI/ErrorBoundary.jsx'
import { RequireResourceAuth } from './auth/RequireResourceAuth.jsx'
import { LoadingState } from './UI/Feedback.jsx'

const Home = lazy(() => import('./Home/Home.jsx'))
const Login = lazy(() => import('./Login/Login.jsx'))
const Portal = lazy(() => import('./Portal/Portal.jsx'))
const Signup = lazy(() => import('./Login/Signup.jsx'))
const ResourceBrowser = lazy(() => import('./Resources/Resources.jsx').then((module) => ({ default: module.ResourceBrowser })))
const ResourceDetails = lazy(() => import('./Resources/Resources.jsx').then((module) => ({ default: module.ResourceDetails })))
const ResourceEditor = lazy(() => import('./Resources/Resources.jsx').then((module) => ({ default: module.ResourceEditor })))
const MyResources = lazy(() => import('./Resources/Resources.jsx').then((module) => ({ default: module.MyResources })))
const AdminResources = lazy(() => import('./Resources/Resources.jsx').then((module) => ({ default: module.AdminResources })))
const CategoryManager = lazy(() => import('./Resources/Resources.jsx').then((module) => ({ default: module.CategoryManager })))
const ResourceFavorites = lazy(() => import('./Resources/Resources.jsx').then((module) => ({ default: module.ResourceFavorites })))
const BorrowRequestDetails = lazy(() => import('./Borrowing/Borrowing.jsx').then((module) => ({ default: module.BorrowRequestDetails })))
const NotificationsPage = lazy(() => import('./Notifications/Notifications.jsx').then((module) => ({ default: module.NotificationsPage })))
const EditProfilePage = lazy(() => import('./Profile/Profile.jsx').then((module) => ({ default: module.EditProfilePage })))
const MyProfilePage = lazy(() => import('./Profile/Profile.jsx').then((module) => ({ default: module.MyProfilePage })))
const PublicUserProfilePage = lazy(() => import('./Profile/Profile.jsx').then((module) => ({ default: module.PublicUserProfilePage })))
const MyReportsPage = lazy(() => import('./Reports/Reports.jsx').then((module) => ({ default: module.MyReportsPage })))
const SubmitReportPage = lazy(() => import('./Reports/Reports.jsx').then((module) => ({ default: module.SubmitReportPage })))
const CommunityDashboard = lazy(() => import('./Community/CommunityDashboard.jsx'))
const ForgotPasswordPage = lazy(() => import('./Login/AuthFlows.jsx').then((module) => ({ default: module.ForgotPasswordPage })))
const ResendVerificationEmailPage = lazy(() => import('./Login/AuthFlows.jsx').then((module) => ({ default: module.ResendVerificationEmailPage })))
const ResetPasswordPage = lazy(() => import('./Login/AuthFlows.jsx').then((module) => ({ default: module.ResetPasswordPage })))
const VerifyEmailPage = lazy(() => import('./Login/AuthFlows.jsx').then((module) => ({ default: module.VerifyEmailPage })))

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <Suspense fallback={<LoadingState label="Loading Lendora…" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/register" element={<Signup />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/resend-verification" element={<ResendVerificationEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/resources" element={<ResourceBrowser />} />
        <Route path="/community" element={<CommunityDashboard />} />
        <Route path="/favorites" element={<RequireResourceAuth><ResourceFavorites /></RequireResourceAuth>} />
        <Route path="/resources/new" element={<RequireResourceAuth><ResourceEditor /></RequireResourceAuth>} />
        <Route path="/resources/:id" element={<ResourceDetails />} />
        <Route path="/borrow-requests/:id" element={<RequireResourceAuth><BorrowRequestDetails /></RequireResourceAuth>} />
        <Route path="/notifications" element={<RequireResourceAuth><NotificationsPage /></RequireResourceAuth>} />
        <Route path="/submit-report" element={<RequireResourceAuth><SubmitReportPage /></RequireResourceAuth>} />
        <Route path="/my-reports" element={<RequireResourceAuth><MyReportsPage /></RequireResourceAuth>} />
        <Route path="/my-profile" element={<RequireResourceAuth><MyProfilePage /></RequireResourceAuth>} />
        <Route path="/my-profile/edit" element={<RequireResourceAuth><EditProfilePage /></RequireResourceAuth>} />
        <Route path="/profiles/:id" element={<PublicUserProfilePage />} />
        <Route path="/resources/:id/edit" element={<RequireResourceAuth><ResourceEditor /></RequireResourceAuth>} />
        <Route path="/my-resources" element={<RequireResourceAuth><MyResources /></RequireResourceAuth>} />
        <Route path="/admin/resources" element={<RequireResourceAuth admin><AdminResources /></RequireResourceAuth>} />
        <Route path="/manage-categories" element={<RequireResourceAuth admin><CategoryManager /></RequireResourceAuth>} />
        <Route path="/lender-portal" element={<Portal role="lender" />} />
        <Route path="/borrower-portal" element={<Portal role="borrower" />} />
        <Route path="/admin-portal" element={<Portal role="admin" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App



