import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Smile, Users, MessageCircle, User, CalendarCheck } from 'lucide-react';

const USER_NAV_ITEMS = [
  { id: 'dashboard', path: '/dashboard', label: 'Beranda', icon: Home },
  { id: 'mood', path: '/mood', label: 'Mood', icon: Smile },
  { id: 'komunitas', path: '/komunitas', label: 'Ruang', icon: Users },
  { id: 'pesan', path: '/pesan', label: 'Pesan', icon: MessageCircle },
  { id: 'profil', path: '/profil', label: 'Profil', icon: User },
];

const DOCTOR_NAV_ITEMS = [
  { id: 'dashboard', path: '/dashboard', label: 'Beranda', icon: Home },
  { id: 'janji-temu', path: '/janji-temu', label: 'Janji', icon: CalendarCheck },
  { id: 'komunitas', path: '/komunitas', label: 'Ruang', icon: Users },
  { id: 'pesan', path: '/pesan', label: 'Pesan', icon: MessageCircle },
  { id: 'profil', path: '/profil', label: 'Profil', icon: User },
];

export default function MobileBottomNav({ hidden = false, user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const isTextInput = (el) => {
      if (!el) return false;
      const tag = el.tagName?.toLowerCase();
      if (tag === 'textarea') return true;
      if (tag === 'input') {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        return !['range', 'checkbox', 'radio', 'button', 'submit', 'file'].includes(type);
      }
      return el.isContentEditable;
    };

    const onFocusIn = (e) => {
      if (window.innerWidth < 1024 && isTextInput(e.target)) {
        setKeyboardOpen(true);
      }
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isTextInput(document.activeElement)) {
          setKeyboardOpen(false);
        }
      }, 120);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  if (hidden) return null;

  const currentPath = location.pathname;
  const navItems = user?.role === 'doctor' ? DOCTOR_NAV_ITEMS : USER_NAV_ITEMS;

  return (
    <nav
      className={`jw-bottom-nav ${keyboardOpen ? 'hidden-keyboard' : ''}`}
      aria-label="Navigasi utama"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          currentPath === item.path ||
          (item.id === 'dashboard' &&
            ['/psikolog', '/janji-temu', '/events', '/profil-praktik'].includes(currentPath));
        return (
          <button
            key={item.id}
            type="button"
            className={`jw-bnav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className="jw-bnav-pill">
              <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
