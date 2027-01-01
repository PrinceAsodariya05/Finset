import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, CalendarDays, ChevronDown, FileUp, LayoutDashboard, LogOut, Moon, ReceiptText, Search, Sun, UserRound, WalletCards } from 'lucide-react';
import api from '../services/api';
import { setSelectedMonth, useSelectedMonth } from '../hooks/useSelectedMonth';
import styles from './Navbar.module.css';

const items = [
  { label: 'Overview', path: '/overview', icon: LayoutDashboard },
  { label: 'Transactions', path: '/transactions', icon: ReceiptText },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Import CSV', path: '/import', icon: FileUp }
];

// Simple prefetch helper for lazy components
const prefetchRoute = (path) => {
  // Mapping paths to their lazy imports (simplified as we can't easily access the lazy instances here)
  // But we can trigger a hover-based prefetch by just doing a dynamic import if we knew the paths.
  // In Vite/React, just hovering over a Link doesn't automatically prefetch the chunk unless configured.
  // We can manually trigger it if we had a registry, but standard practice is to let the user's intent
  // (hover/focus) trigger the chunk load.
  const routeMap = {
    '/overview': () => import('../pages/Overview/Overview'),
    '/transactions': () => import('../pages/Transactions/Transactions'),
    '/analytics': () => import('../pages/Analytics/Analytics'),
    '/import': () => import('../pages/Import/Import'),
    '/settings': () => import('../pages/Settings/Settings'),
  };

  if (routeMap[path]) {
    routeMap[path]().catch(() => {});
  }
};

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const profileRef = useRef(null);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState(localStorage.getItem('finset-theme') || 'light');
  const [profileOpen, setProfileOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('finset-user') || '{}'); } catch { return {}; }
  });
  const month = useSelectedMonth();
  const name = user.displayName || user.username || 'Finset user';

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const syncProfile = () => {
      try { setUser(JSON.parse(localStorage.getItem('finset-user') || '{}')); } catch { setUser({}); }
    };
    window.addEventListener('finset:profile-updated', syncProfile);
    return () => window.removeEventListener('finset:profile-updated', syncProfile);
  }, []);

  useEffect(() => {
    const syncTheme = () => setTheme(localStorage.getItem('finset-theme') || 'light');
    window.addEventListener('finset:theme-change', syncTheme);
    return () => window.removeEventListener('finset:theme-change', syncTheme);
  }, []);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [profileOpen]);

  // Idle prefetch
  useEffect(() => {
    const idleCallback = window.requestIdleCallback || ((cb) => setTimeout(cb, 1000));
    const handle = idleCallback(() => {
      items.forEach(item => prefetchRoute(item.path));
      prefetchRoute('/settings');
    });
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(handle);
      else clearTimeout(handle);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('finset-theme', next);
    document.documentElement.dataset.theme = next;
    window.dispatchEvent(new Event('finset:theme-change'));
  };

  const search = (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    navigate(`/transactions?q=${encodeURIComponent(query.trim())}`);
  };

  const logout = () => {
    api('/auth/logout', { method: 'POST' }).catch((error) => console.error('Sign-out request failed:', error));
    localStorage.removeItem('finset-user');
    navigate('/login', { replace: true });
  };

  return (
    <>
      <aside className={styles.sidebar}>
        <Link
          to="/overview"
          className={styles.brand}
          onMouseEnter={() => prefetchRoute('/overview')}
          onFocus={() => prefetchRoute('/overview')}
        >
          <span className={styles.brandIcon}><WalletCards size={19} /></span><span>Finset</span>
        </Link>
        <span className={styles.menuLabel}>WORKSPACE</span>
        <nav className={styles.sideNav} aria-label="Main navigation">
          {items.map(({ label, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={`${styles.navLink} ${location.pathname === path ? styles.active : ''}`}
              onMouseEnter={() => prefetchRoute(path)}
              onFocus={() => prefetchRoute(path)}
            >
              <Icon size={18} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.userCard}><span className={styles.avatar}>{name.charAt(0).toUpperCase()}</span><div><strong>{name}</strong><small>Personal account</small></div></div>
        </div>
      </aside>

      <header className={styles.topbar}>
        <form className={styles.search} onSubmit={search}>
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions..." aria-label="Search transactions" />
        </form>
        <time className={styles.dateTime} dateTime={now.toISOString()}>
          <span>{now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}</span>
          <strong>{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</strong>
        </time>
        <div className={styles.topActions}>
          <label className={styles.monthPicker}><CalendarDays size={16} /><input type="month" value={month} onChange={(event) => {
            setSelectedMonth(event.target.value);
          }} aria-label="Selected month" /></label>
          <button type="button" onClick={toggleTheme} className={styles.iconButton} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <div className={styles.profileWrap} ref={profileRef}>
            <button type="button" className={styles.profileButton} aria-label={`Open ${name}'s profile menu`} aria-haspopup="menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>
              <span className={styles.topAvatar}>{name.charAt(0).toUpperCase()}</span>
              <ChevronDown size={14} className={profileOpen ? styles.chevronOpen : ''} />
            </button>
            {profileOpen && (
              <div className={styles.profileMenu} role="menu" aria-label="Profile menu">
                <div className={styles.profileMenuHeader}>
                  <span className={styles.menuAvatar}>{name.charAt(0).toUpperCase()}</span>
                  <div><strong>{name}</strong><small>{user.username || 'Personal account'}</small></div>
                </div>
                <Link
                  to="/settings"
                  role="menuitem"
                  className={styles.menuItem}
                  onClick={() => setProfileOpen(false)}
                  onMouseEnter={() => prefetchRoute('/settings')}
                  onFocus={() => prefetchRoute('/settings')}
                >
                  <UserRound size={16} /> Profile &amp; settings
                </Link>
                <button type="button" role="menuitem" className={`${styles.menuItem} ${styles.menuSignOut}`} onClick={logout}>
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className={styles.mobileNav} aria-label="Mobile navigation">
        {items.map(({ label, path, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className={`${styles.mobileLink} ${location.pathname === path ? styles.mobileActive : ''}`}
            aria-label={label}
            onMouseEnter={() => prefetchRoute(path)}
            onFocus={() => prefetchRoute(path)}
          >
            <Icon size={19} /><span>{label === 'Import CSV' ? 'Import' : label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
};

export default Navbar;