import { Link, useNavigate } from 'react-router-dom';
import {
  Home,
  Smile,
  Users,
  MessageCircle,
  Search,
  CalendarCheck,
  Calendar,
  AlertCircle,
  Settings,
  LogOut,
  Stethoscope,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import JiwaraLogo from '../../common/JiwaraLogo';

const initialOf = (name = '') => (name.trim()[0] || 'A').toUpperCase();

export default function DashboardSidebar({
  activeMenu = 'dashboard',
  user,
  onLogout,
  onCloseSidebar,
  collapsed = false,
  onToggleCollapse,
}) {
  const navigate = useNavigate();

  const handleLogoutClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onLogout?.();
  };

  const isDoctor = user?.role === 'doctor';

  const navItems = [
    { id: 'dashboard', label: 'Beranda', path: '/dashboard', icon: Home },
    ...(!isDoctor ? [{ id: 'mood', label: 'Mood', path: '/mood', icon: Smile }] : []),
    { id: 'komunitas', label: 'Komunitas', path: '/komunitas', icon: Users },
    { id: 'pesan', label: 'Pesan', path: '/pesan', icon: MessageCircle },
    ...(!isDoctor ? [{ id: 'psikolog', label: 'Cari Psikolog', path: '/psikolog', icon: Search }] : []),
    { id: 'janji-temu', label: 'Janji Temu', path: '/janji-temu', icon: CalendarCheck },
    { id: 'events', label: 'Events', path: '/events', icon: Calendar },
  ];

  if (isDoctor || user?.role === 'user') {
    navItems.push({
      id: 'profil-praktik',
      label: isDoctor ? 'Profil Praktik' : 'Mitra Psikolog',
      path: '/profil-praktik',
      icon: Stethoscope,
    });
  }

  const roleSubtitle =
    user?.role === 'doctor'
      ? 'Ruang Praktik'
      : user?.role === 'admin'
        ? 'Panel Admin'
        : 'Ruang Pulih & Diri';

  const roleClass =
    user?.role === 'doctor'
      ? 'role-doctor'
      : user?.role === 'admin'
        ? 'role-admin'
        : '';

  const go = (path) => {
    navigate(path);
    onCloseSidebar?.();
  };

  return (
    <aside className={`jw-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Navigasi desktop">
      {onToggleCollapse && (
        <button
          type="button"
          className="jw-sidebar-toggle-btn"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Buka sidebar' : 'Tutup sidebar'}
          title={collapsed ? 'Buka sidebar' : 'Tutup sidebar'}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      )}

      <Link to="/dashboard" className="jw-sidebar-brand" title={collapsed ? 'Jiwara — Beranda' : undefined}>
        <JiwaraLogo size={38} variant="badge" />
        <div className="jw-sidebar-brand-text">
          <span className="jw-sidebar-brand-title">Jiwara</span>
          <span className={`jw-sidebar-brand-role ${roleClass}`}>{roleSubtitle}</span>
        </div>
      </Link>

      <nav className="jw-sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeMenu === item.id ||
            (item.id === 'komunitas' && activeMenu.startsWith('komunitas/')) ||
            (item.id === 'psikolog' && activeMenu.startsWith('psikolog/'));
          return (
            <button
              key={item.id}
              type="button"
              className={`jw-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => go(item.path)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
              <span className="jw-nav-label">{item.label}</span>
            </button>
          );
        })}

        <div className="jw-sidebar-divider" />

        <button
          type="button"
          className={`jw-nav-item crisis ${activeMenu === 'krisis' ? 'active' : ''}`}
          onClick={() => go('/krisis')}
          aria-current={activeMenu === 'krisis' ? 'page' : undefined}
          aria-label="Bantuan & Krisis"
          title={collapsed ? 'Bantuan & Krisis' : undefined}
        >
          <AlertCircle size={19} />
          <span className="jw-nav-label">Bantuan &amp; Krisis</span>
        </button>

        <button
          type="button"
          className={`jw-nav-item ${activeMenu === 'pengaturan' ? 'active' : ''}`}
          onClick={() => go('/pengaturan')}
          aria-current={activeMenu === 'pengaturan' ? 'page' : undefined}
          aria-label="Pengaturan"
          title={collapsed ? 'Pengaturan' : undefined}
        >
          <Settings size={19} />
          <span className="jw-nav-label">Pengaturan</span>
        </button>

        {user?.role === 'admin' && (
          <button
            type="button"
            className={`jw-nav-item ${activeMenu === 'admin' ? 'active' : ''}`}
            onClick={() => go('/admin')}
            aria-label="Moderasi"
            title={collapsed ? 'Moderasi' : undefined}
          >
            <ShieldCheck size={19} />
            <span className="jw-nav-label">Moderasi</span>
          </button>
        )}
      </nav>

      <div className="jw-sidebar-user">
        <button
          type="button"
          onClick={() => go('/profil')}
          className="jw-sidebar-user-btn"
          title="Lihat Profil"
          aria-label="Lihat Profil"
        >
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user?.name || 'Profil'}
              className="jw-avatar"
              style={{ width: 40, height: 40 }}
            />
          ) : (
            <span className="jw-avatar" style={{ width: 40, height: 40, fontSize: 15 }}>
              {initialOf(user?.name)}
            </span>
          )}
          <div className="jw-sidebar-user-info">
            <span className="jw-sidebar-user-name">{user?.name || 'Pengguna'}</span>
            <span className="jw-sidebar-user-meta">
              {user?.role === 'doctor' ? 'Psikolog Terverifikasi' : 'Anggota Jiwara'}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="jw-icon-btn ghost"
          onClick={handleLogoutClick}
          title="Keluar"
          aria-label="Keluar dari akun"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
