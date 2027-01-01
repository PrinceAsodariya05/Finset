import { useEffect, useState } from 'react';
import { Save, SunMoon, UserRound, WalletCards } from 'lucide-react';
import { fetchProfile, updateProfile } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import styles from './Settings.module.css';

const Settings = () => {
  const [form, setForm] = useState({
    displayName: '',
    monthlySalary: '',
    monthlyFixedBills: '',
    monthlySavingsTarget: '',
    startingBalance: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('finset-theme') || 'light');
  const { showToast } = useToast();

  useEffect(() => {
    fetchProfile()
      .then(({ user }) => setForm({
        displayName: user.displayName || '',
        monthlySalary: user.monthlySalary || 0,
        monthlyFixedBills: user.monthlyFixedBills || 0,
        monthlySavingsTarget: user.monthlySavingsTarget || 0,
        startingBalance: user.startingBalance || 0
      }))
      .catch(() => showToast('Could not load your settings.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const change = (field) => (event) => setForm(current => ({ ...current, [field]: event.target.value }));
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('finset-theme', next);
    document.documentElement.dataset.theme = next;
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { user } = await updateProfile({
        displayName: form.displayName,
        monthlySalary: Number(form.monthlySalary || 0),
        monthlyFixedBills: Number(form.monthlyFixedBills || 0),
        monthlySavingsTarget: Number(form.monthlySavingsTarget || 0),
        startingBalance: Number(form.startingBalance || 0)
      });
      localStorage.setItem('finset-user', JSON.stringify(user));
      showToast('Your settings are saved.', 'success');
    } catch (error) {
      showToast(error.message || 'Could not save your settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <main className={styles.page}><div className={styles.skeleton} /></main>;

  return (
    <main className={styles.page}>
      <header className={styles.pageHeading}>
        <span className={styles.kicker}>Your preferences</span>
        <h1>Settings</h1>
        <p>Set your income and budget amounts yourself. Nothing is pre-filled.</p>
      </header>

      <form className={styles.card} onSubmit={save}>
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon}><UserRound size={19} /></span>
          <div><h2>Your profile</h2><p>The name shown on your overview.</p></div>
        </div>
        <label className={styles.field}>
          <span>Display name</span>
          <input value={form.displayName} onChange={change('displayName')} placeholder="Enter your name" autoComplete="name" />
        </label>

        <div className={styles.divider} />
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon}><WalletCards size={19} /></span>
          <div><h2>Current balance</h2><p>Set your balance before Finset-tracked entries; recorded income and spending update it.</p></div>
        </div>
        <label className={styles.field}>
          <span>Starting balance</span>
          <input type="number" min="0" step="0.01" value={form.startingBalance} onChange={change('startingBalance')} placeholder="0" />
        </label>

        <div className={styles.divider} />
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon}><span>₹</span></span>
          <div><h2>Monthly plan</h2><p>Enter only what applies to you; zero is okay.</p></div>
        </div>
        <div className={styles.fieldsGrid}>
          <label className={styles.field}>
            <span>Monthly salary</span>
            <input type="number" min="0" step="0.01" value={form.monthlySalary} onChange={change('monthlySalary')} placeholder="0" />
          </label>
          <label className={styles.field}>
            <span>Fixed bills</span>
            <input type="number" min="0" step="0.01" value={form.monthlyFixedBills} onChange={change('monthlyFixedBills')} placeholder="0" />
          </label>
          <label className={styles.field}>
            <span>Savings target</span>
            <input type="number" min="0" step="0.01" value={form.monthlySavingsTarget} onChange={change('monthlySavingsTarget')} placeholder="0" />
          </label>
        </div>
        <button className={styles.save} disabled={saving}><Save size={17} /> {saving ? 'Saving…' : 'Save settings'}</button>
      </form>

      <section className={styles.card}>
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon}><SunMoon size={19} /></span>
          <div><h2>Appearance</h2><p>Choose the theme for this device.</p></div>
        </div>
        <button type="button" className={styles.themeControl} onClick={toggleTheme}>
          <span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
          <span className={`${styles.toggle} ${theme === 'dark' ? styles.toggleOn : ''}`}><i /></span>
        </button>
      </section>
    </main>
  );
};

export default Settings;
