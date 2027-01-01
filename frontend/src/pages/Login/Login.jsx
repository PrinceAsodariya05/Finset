import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, WalletCards } from 'lucide-react';
import { login } from '../../services/api';
import styles from './Login.module.css';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Username and password are required.');
      return;
    }

    try {
      const response = await login(username, password);
      localStorage.setItem('finset-user', JSON.stringify(response.user));
      navigate(location.state?.from?.pathname || '/overview', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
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
            <span className={styles.eyebrow}>Personal finance, simplified</span>
            <h1>Know exactly what you can spend.</h1>
            <p>Track your money, understand your habits, and move toward every goal with clarity.</p>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricDot} />
            <div>
              <strong>One clear picture</strong>
              <small>Income, expenses and savings</small>
            </div>
          </div>
        </aside>

        <div className={styles.formPanel}>
          <div className={styles.mobileBrand}>
            <span className={styles.brandMark}><WalletCards size={20} /></span>
            Finset
          </div>
          <div className={styles.formHeading}>
            <span className={styles.eyebrow}>Welcome back</span>
            <h2>Sign in to your account</h2>
            <p>Continue to your financial overview.</p>
          </div>

          {error && <div className={styles.error} role="alert">{error}</div>}

          <form onSubmit={handleSubmit} className={styles.form}>
            <label className={styles.field}>
              <span>Username</span>
              <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" placeholder="Enter your username" />
            </label>

            <label className={styles.field}>
              <span>Password</span>
              <div className={styles.passwordWrap}>
                <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter your password" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <button type="submit" className={styles.submit}>
              Login <ArrowRight size={18} />
            </button>
          </form>

          <p className={styles.switchCopy}>
            New to Finset? <Link to="/signup">Create an account</Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;
