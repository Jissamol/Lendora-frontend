import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './UI/ErrorBoundary.jsx'
import Home from './Home/Home.jsx'
import Login from './Login/Login.jsx'
import Portal from './Portal/Portal.jsx'
import Signup from './Login/Signup.jsx'
import {
  AdminResources,
  CategoryManager,
  MyResources,
  ResourceFavorites,
  RequireResourceAuth,
  ResourceBrowser,
  ResourceDetails,
  ResourceEditor,
} from './Resources/Resources.jsx'
import { BorrowRequestDetails } from './Borrowing/Borrowing.jsx'
import { NotificationsPage } from './Notifications/Notifications.jsx'
import { EditProfilePage, MyProfilePage, PublicUserProfilePage } from './Profile/Profile.jsx'
import { MyReportsPage, SubmitReportPage } from './Reports/Reports.jsx'
import CommunityDashboard from './Community/CommunityDashboard.jsx'
import {
  ForgotPasswordPage,
  ResendVerificationEmailPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './Login/AuthFlows.jsx'

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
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
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App



