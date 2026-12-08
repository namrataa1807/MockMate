import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/lib/auth';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import Onboarding from '@/pages/Onboarding';
import Landing from '@/pages/Landing';
import Features from '@/pages/Features';
import HowItWorks from '@/pages/HowItWorks';
import { AppLayout, RequireOnboarding } from '@/pages/AppLayout';
import Dashboard from '@/pages/Dashboard';
import Setup from '@/pages/Setup';
import InterviewRoom from '@/pages/InterviewRoom';
import Report from '@/pages/Report';
import History from '@/pages/History';
import Performance from '@/pages/Performance';
import Recommendations from '@/pages/Recommendations';
import Profile from '@/pages/Profile';
import Settings from '@/pages/Settings';

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream-100 px-5 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-ink-50">404</p>
      <h1 className="mt-3 font-display text-4xl font-bold text-ink-900">Page not found</h1>
      <a href="/" className="btn-primary mt-6">Back to home</a>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/features" element={<Features />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/app" element={<AppLayout />}>
            <Route path="dashboard" element={<RequireOnboarding><Dashboard /></RequireOnboarding>} />
            <Route path="setup" element={<RequireOnboarding><Setup /></RequireOnboarding>} />
            <Route path="interview" element={<RequireOnboarding><InterviewRoom /></RequireOnboarding>} />
            <Route path="report/:id" element={<RequireOnboarding><Report /></RequireOnboarding>} />
            <Route path="history" element={<RequireOnboarding><History /></RequireOnboarding>} />
            <Route path="performance" element={<RequireOnboarding><Performance /></RequireOnboarding>} />
            <Route path="recommendations" element={<RequireOnboarding><Recommendations /></RequireOnboarding>} />
            <Route path="profile" element={<RequireOnboarding><Profile /></RequireOnboarding>} />
            <Route path="settings" element={<RequireOnboarding><Settings /></RequireOnboarding>} />
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
