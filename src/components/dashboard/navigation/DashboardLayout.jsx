import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import DashboardSidebar from './DashboardSidebar';
import MobileBottomNav from './MobileBottomNav';
import { DashboardNavProvider } from '../../../context/DashboardNavContext';

export default function DashboardLayout({ user, onLogout, onUpdateUser, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [hiddenNavPath, setHiddenNavPath] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('jiwara_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('jiwara_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const path = location.pathname.replace(/^\//, '');
  const activeMenu = !path || path === 'dashboard' ? 'dashboard' : path;

  // Sub-halaman mobile (detail cerita, detail psikolog, pengaturan, krisis) pakai back header, tanpa bottom nav.
  const isSubpageRoute =
    /^komunitas\/.+/.test(path) ||
    /^psikolog\/.+/.test(path) ||
    path === 'pengaturan' ||
    path === 'krisis';

  const shouldHideBottomNav = isSubpageRoute || hiddenNavPath === location.pathname;

  const navContextValue = {
    isSidebarOpen: !sidebarCollapsed,
    sidebarCollapsed,
    toggleSidebar,
    closeSidebar: () => setSidebarCollapsed(true),
    openCrisisModal: () => navigate('/krisis'),
    openSettingsModal: () => navigate('/pengaturan'),
    setHideBottomNav: (hide) => setHiddenNavPath(hide ? location.pathname : null),
    isSubpage: shouldHideBottomNav,
    onUpdateUser,
  };

  return (
    <DashboardNavProvider value={navContextValue}>
      <div className={`jw-shell ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
        <DashboardSidebar
          activeMenu={activeMenu}
          user={user}
          onLogout={onLogout}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
        />

        <div className="jw-main-area">
          {isOffline && (
            <div className="jw-offline-banner" role="status">
              <WifiOff size={14} />
              <span>Kamu sedang offline — cerita tersimpan lokal</span>
            </div>
          )}
          {children}
        </div>

        <MobileBottomNav hidden={shouldHideBottomNav} user={user} />
      </div>
    </DashboardNavProvider>
  );
}
