import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, WalletCards } from 'lucide-react';
import { signup } from '../../services/api';
import styles from '../Login/Login.module.css';
const Signup = () => {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Username and password are required.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      const response = await signup(username, password, displayName);
      localStorage.setItem('finset-user', JSON.stringify(response.user));
      navigate('/overview');
    } catch (err) {
      setError(err.message || 'Signup failed. Please try again.');
    }
  };

  return (
    <main className={styles.authPage}>
      <section className={styles.authCard}>
        <aside className={styles.brandPanel}>
          <Link to="/" className={styles.brand} aria-label="Finset home">
            <span className={styles.brandMark}><WalletCards size={22} /></span>
            Finset
          </Link>
          <div className={styles.brandCopy}>
            <span className={styles.eyebrow}>Build better money habits</span>
            <h1>Your finances, finally in focus.</h1>
            <p>Start with a simple view of your spending and make every rupee count.</p>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricDot} />
            <div>
              <strong>Free to get started</strong>
              <small>Set up your account in seconds</small>
            </div>
          </div>
        </aside>

        <div className={styles.formPanel}>
          <div className={styles.mobileBrand}>
            <span className={styles.brandMark}><WalletCards size={20} /></span>
            Finset
          </div>
          <div className={styles.formHeading}>
            <span className={styles.eyebrow}>Create your account</span>
            <h2>Start managing your money</h2>
            <p>A clearer financial future starts here.</p>
          </div>

          {error && <div className={styles.error} role="alert">{error}</div>}

          <form onSubmit={handleSubmit} className={styles.form}>
            <label className={styles.field}>
              <span>Your name</span>
              <input id="displayName" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" placeholder="How should we show your name?" />
            </label>
            <label className={styles.field}>
              <span>Username</span>
              <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" placeholder="Choose a username" />
            </label>

            <label className={styles.field}>
              <span>Password</span>
              <div className={styles.passwordWrap}>
                <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" placeholder="At least 6 characters" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <button type="submit" className={styles.submit}>
              Create account <ArrowRight size={18} />
            </button>
          </form>

          <p className={styles.switchCopy}>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Signup;
