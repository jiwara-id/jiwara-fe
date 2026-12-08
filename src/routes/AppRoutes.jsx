import { useEffect, useState } from 'react';
import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import HomePage from '../pages/HomePage';
import OnboardingPage from '../pages/OnboardingPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import AuthCallbackPage from '../pages/AuthCallbackPage';
import DashboardPage from '../pages/DashboardPage';
import MoodReflectionPage from '../pages/MoodReflectionPage';
import MessagesPage from '../pages/MessagesPage';
import KomunitasPage from '../pages/KomunitasPage';
import PostDetailPage from '../pages/PostDetailPage';
import PsikologPage from '../pages/PsikologPage';
import PsychologistDetailPage from '../pages/PsychologistDetailPage';
import JanjiTemuPage from '../pages/JanjiTemuPage';
import EventsPage from '../pages/EventsPage';
import ProfilPsikologPage from '../pages/ProfilPsikologPage';
import PsychologistOnboardingPage from '../pages/PsychologistOnboardingPage';
import AdminVerifikasiPage from '../pages/AdminVerifikasiPage';
import ProfilePage from '../pages/ProfilePage';
import SettingsPage from '../pages/SettingsPage';
import BantuanKrisisPage from '../pages/BantuanKrisisPage';
import NotFoundPage from '../pages/NotFoundPage';
import DashboardLayout from '../components/dashboard/navigation/DashboardLayout';
import { getMyPsychologistOnboarding } from '../service/psychologistService';

const PSYCHOLOGIST_AREA_STATUSES = ['DRAFT', 'PENDING', 'REJECTED', 'VERIFIED'];

function useIsMobileOrPwa() {
  const getMatch = () => {
    if (typeof window === 'undefined') return false;
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const isPwa =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    return isMobile || isPwa;
  };

  const [mobileOrPwa, setMobileOrPwa] = useState(getMatch);

  useEffect(() => {
    const mobileMq = window.matchMedia('(max-width: 768px)');
    const pwaMq = window.matchMedia('(display-mode: standalone)');
    const update = () => setMobileOrPwa(mobileMq.matches || pwaMq.matches || window.navigator.standalone === true);

    mobileMq.addEventListener('change', update);
    pwaMq.addEventListener('change', update);
    return () => {
      mobileMq.removeEventListener('change', update);
      pwaMq.removeEventListener('change', update);
    };
  }, []);

  return mobileOrPwa;
}

function DashboardLayoutWrapper({ user, onLogout, onUpdateUser }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <DashboardLayout user={user} onLogout={onLogout} onUpdateUser={onUpdateUser}>
      <Outlet />
    </DashboardLayout>
  );
}

/**
 * `/profil-praktik` hanya untuk psikolog terverifikasi atau pendaftar yang sudah mulai onboarding.
 * Pengguna murni diarahkan kembali ke dashboard; `/onboarding-psikolog` tetap jadi pintu pengajuan.
 */
function PsychologistAreaGuard({ user, onLogout, onUpdateUser }) {
  const isDoctor = user?.role === 'doctor';
  const [onboardingStatus, setOnboardingStatus] = useState(null);

  useEffect(() => {
    if (!user || isDoctor) return undefined;

    let cancelled = false;
    getMyPsychologistOnboarding()
      .then((onboarding) => {
        if (!cancelled) setOnboardingStatus(onboarding?.status || 'UNKNOWN');
      })
      .catch(() => {
        if (!cancelled) setOnboardingStatus('UNKNOWN');
      });

    return () => {
      cancelled = true;
    };
  }, [isDoctor, user]);

  const allowed = !user
    ? false
    : isDoctor
      ? true
      : onboardingStatus === null
        ? null
        : PSYCHOLOGIST_AREA_STATUSES.includes(onboardingStatus);

  if (allowed === null) {
    return (
      <div className="jw-content" style={{ paddingTop: 24 }}>
        <div className="jw-skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <ProfilPsikologPage
      user={user}
      onLogout={onLogout}
      onUpdateUser={onUpdateUser}
    />
  );
}

export default function AppRoutes({ user, postAuthRedirect, onAuthSuccess, onLogout, onUpdateUser }) {
  const isMobileOrPwa = useIsMobileOrPwa();

  return (
    <Routes>
      <Route
        path="/"
        element={
          isMobileOrPwa ? (
            user ? <Navigate to="/dashboard" replace /> : <OnboardingPage />
          ) : (
            <HomePage user={user} onLogout={onLogout} />
          )
        }
      />
      <Route
        path="/onboarding"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : isMobileOrPwa ? (
            <OnboardingPage />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      <Route
        path="/login"
        element={user ? <Navigate to={postAuthRedirect || '/dashboard'} replace /> : <LoginPage onAuthSuccess={onAuthSuccess} />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={postAuthRedirect || '/dashboard'} replace /> : <RegisterPage onAuthSuccess={onAuthSuccess} />}
      />
      <Route path="/auth/callback" element={<AuthCallbackPage onAuthSuccess={onAuthSuccess} />} />
      <Route path="/admin" element={<AdminVerifikasiPage />} />
      <Route
        path="/onboarding-psikolog"
        element={
          user ? (
            <PsychologistOnboardingPage user={user} onLogout={onLogout} onUpdateUser={onUpdateUser} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Krisis selalu dapat diakses, baik sudah maupun belum login */}
      <Route
        path="/krisis"
        element={
          user ? (
            <DashboardLayout user={user} onLogout={onLogout} onUpdateUser={onUpdateUser}>
              <BantuanKrisisPage user={user} />
            </DashboardLayout>
          ) : (
            <BantuanKrisisPage standalone />
          )
        }
      />

      {/* Shared Dashboard Layout Shell */}
      <Route element={<DashboardLayoutWrapper user={user} onLogout={onLogout} onUpdateUser={onUpdateUser} />}>
        <Route path="/dashboard" element={<DashboardPage user={user} onLogout={onLogout} />} />
        <Route path="/mood" element={<MoodReflectionPage user={user} onLogout={onLogout} />} />
        <Route path="/pesan" element={<MessagesPage user={user} onLogout={onLogout} />} />
        <Route path="/komunitas" element={<KomunitasPage user={user} onLogout={onLogout} />} />
        <Route path="/komunitas/:id" element={<PostDetailPage user={user} />} />
        <Route path="/psikolog" element={<PsikologPage user={user} onLogout={onLogout} />} />
        <Route path="/psikolog/:id" element={<PsychologistDetailPage user={user} />} />
        <Route path="/janji-temu" element={<JanjiTemuPage user={user} onLogout={onLogout} />} />
        <Route path="/events" element={<EventsPage user={user} onLogout={onLogout} />} />
        <Route path="/profil-praktik" element={<PsychologistAreaGuard user={user} onLogout={onLogout} onUpdateUser={onUpdateUser} />} />
        <Route path="/profil" element={<ProfilePage user={user} onLogout={onLogout} />} />
        <Route path="/pengaturan" element={<SettingsPage user={user} onUpdateUser={onUpdateUser} />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
