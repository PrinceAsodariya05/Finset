import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, CalendarDays, FileUp, LayoutDashboard, LogOut, Moon, ReceiptText, Search, Settings, Sun, WalletCards } from 'lucide-react';
import api from '../services/api';
import styles from './Navbar.module.css';

const items = [
  { label: 'Overview', path: '/overview', icon: LayoutDashboard },
  { label: 'Transactions', path: '/transactions', icon: ReceiptText },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Import CSV', path: '/import', icon: FileUp },
  { label: 'Settings', path: '/settings', icon: Settings }
];

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState(localStorage.getItem('finset-theme') || 'light');
  const [user] = useState(() => {
    try { return JSON.parse(localStorage.getItem('finset-user') || '{}'); } catch { return {}; }
  });
  const month = localStorage.getItem('finset-month') || new Date().toISOString().slice(0, 7);
  const name = user.displayName || user.username || 'Finset user';

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('finset-theme', next);
    document.documentElement.dataset.theme = next;
  };

  const search = (event) => {
    event.preventDefault();
    navigate(`/transactions?q=${encodeURIComponent(query.trim())}`);
  };

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch (error) { console.error('Sign-out request failed:', error); }
    localStorage.removeItem('finset-user');
    navigate('/login');
  };

  return (
    <>
      <aside className={styles.sidebar}>
        <Link to="/overview" className={styles.brand}>
          <span className={styles.brandIcon}><WalletCards size={19} /></span><span>Finset</span>
        </Link>
        <span className={styles.menuLabel}>WORKSPACE</span>
        <nav className={styles.sideNav} aria-label="Main navigation">
          {items.map(({ label, path, icon: Icon }) => (
            <Link key={path} to={path} className={`${styles.navLink} ${location.pathname === path ? styles.active : ''}`}>
              <Icon size={18} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.userCard}><span className={styles.avatar}>{name.charAt(0).toUpperCase()}</span><div><strong>{name}</strong><small>Personal account</small></div></div>
          <button type="button" className={styles.sidebarLogout} onClick={logout}><LogOut size={17} /> Sign out</button>
        </div>
      </aside>

      <header className={styles.topbar}>
        <form className={styles.search} onSubmit={search}>
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions..." aria-label="Search transactions" />
        </form>
        <div className={styles.topActions}>
          <label className={styles.monthPicker}><CalendarDays size={16} /><input type="month" value={month} onChange={(event) => {
            localStorage.setItem('finset-month', event.target.value);
            window.location.reload();
          }} aria-label="Selected month" /></label>
          <button type="button" onClick={toggleTheme} className={styles.iconButton} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button type="button" className={styles.topAvatar} title={`Sign out ${name}`} aria-label={`Sign out ${name}`} onClick={logout}>{name.charAt(0).toUpperCase()}</button>
        </div>
      </header>

      <nav className={styles.mobileNav} aria-label="Mobile navigation">
        {items.map(({ label, path, icon: Icon }) => (
          <Link key={path} to={path} className={`${styles.mobileLink} ${location.pathname === path ? styles.mobileActive : ''}`} aria-label={label}>
            <Icon size={19} /><span>{label === 'Import CSV' ? 'Import' : label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
};

export default Navbar;
