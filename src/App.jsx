import { useCallback, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppRoutes from './routes/AppRoutes';
import { clearOAuthIntent, getCachedUser, restoreSession, logoutService } from './service/authService';
import LogoutConfirmModal from './components/common/LogoutConfirmModal';
import './App.css';

function App() {
  const [user, setUser] = useState(getCachedUser);
  const [postAuthRedirect, setPostAuthRedirect] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();

  // Validasi sesi tersimpan ke backend saat aplikasi dibuka / di-refresh.
  useEffect(() => {
    let cancelled = false;
    restoreSession().then((restored) => {
      if (!cancelled) setUser(restored);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthSuccess = useCallback((userData) => {
    const { redirectTo, ...cleanUser } = userData || {};
    const target = redirectTo || '/dashboard';
    // Niat daftar psikolog baru boleh dihapus setelah tujuannya dipakai.
    clearOAuthIntent();
    setPostAuthRedirect(target);
    setUser(cleanUser);
    navigate(target, { replace: true });
  }, [navigate]);

  const handleUpdateUser = useCallback((updatedUserData) => {
    setUser((prev) => ({
      ...prev,
      ...updatedUserData,
    }));
  }, []);

  const handleLogoutRequest = () => {
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutService();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
      setPostAuthRedirect(null);
      setUser(null);
      navigate('/login', { replace: true });
    }
  };

  const handleCancelLogout = () => {
    if (!isLoggingOut) {
      setShowLogoutModal(false);
      if (window.location.pathname === '/login' || window.location.pathname === '/register') {
        navigate('/dashboard', { replace: true });
      }
    }
  };

  return (
    <>
      <AppRoutes
        user={user}
        postAuthRedirect={postAuthRedirect}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogoutRequest}
        onUpdateUser={handleUpdateUser}
      />
      {showLogoutModal && (
        <LogoutConfirmModal
          user={user}
          onConfirm={handleConfirmLogout}
          onCancel={handleCancelLogout}
          isSubmitting={isLoggingOut}
        />
      )}
    </>
  );
}

export default App;
