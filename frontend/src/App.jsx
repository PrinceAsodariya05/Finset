import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import { fetchProfile } from './services/api';
import './styles/variables.css';
import './styles/global.css';

const Overview = lazy(() => import('./pages/Overview/Overview'));
const Login = lazy(() => import('./pages/Login/Login'));
const Signup = lazy(() => import('./pages/Signup/Signup'));
const Transactions = lazy(() => import('./pages/Transactions/Transactions'));
const Analytics = lazy(() => import('./pages/Analytics/Analytics'));
const Import = lazy(() => import('./pages/Import/Import'));
const Settings = lazy(() => import('./pages/Settings/Settings'));

function RouteRobots({ content }) {
  useEffect(() => {
    let robots = document.querySelector('meta[name="robots"]');
    const created = !robots;
    const previous = robots ? robots.getAttribute('content') : null;

    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', content);

    return () => {
      if (!robots || !robots.isConnected) return;
      if (created) {
        robots.remove();
      } else if (previous !== null) {
        robots.setAttribute('content', previous);
      }
    };
  }, [content]);

  return null;
}

function PrivateShell() {
  const location = useLocation();
  const [auth, setAuth] = useState({ status: 'checking', user: null, error: '' });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const cachedTheme = localStorage.getItem('finset-theme');
    if (cachedTheme) document.documentElement.dataset.theme = cachedTheme;
  }, []);

  useEffect(() => {
    let active = true;
    fetchProfile().then(({ user }) => {
      if (!active) return;
      localStorage.setItem('finset-user', JSON.stringify(user));
      setAuth({ status: 'authenticated', user, error: '' });
    }).catch((error) => {
      if (!active) return;
      if (error.status === 401 || error.status === 404) {
        localStorage.removeItem('finset-user');
        setAuth({ status: 'signed-out', user: null, error: '' });
      } else {
        setAuth({ status: 'error', user: null, error: error.message || 'Finset could not reach the API.' });
      }
    });
    return () => { active = false; };
  }, [retry]);

  if (auth.status === 'checking') {
    return <main className="app-content" role="status" aria-busy="true" style={{ padding: '40px', textAlign: 'center' }}>Checking your session…</main>;
  }
  if (auth.status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (auth.status === 'error') {
    return (
      <main className="app-content" role="alert" style={{ padding: '40px 20px', textAlign: 'center' }}>
        <h1>Finset is temporarily unavailable</h1>
        <p>{auth.error}</p>
        <button type="button" onClick={() => setRetry((current) => current + 1)}>Try again</button>
      </main>
    );
  }

  return (
    <>
      <RouteRobots content="noindex, nofollow" />
      <Navbar user={auth.user} />
      <div className="app-content">
        <div className="view-transition-wrapper">
          <Outlet />
        </div>
      </div>
    </>
  );
}

function App() {
  return (
    <ToastProvider>
      <Router>
        <Suspense fallback={<div role="status" aria-busy="true" style={{ padding: '40px', textAlign: 'center', color: 'var(--app-muted)' }}>Loading Finset…</div>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route element={<PrivateShell />}>
              <Route path="/" element={<Navigate to="/overview" replace />} />
              <Route path="/overview" element={<Overview />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/import" element={<Import />} />
              <Route path="/settings" element={<Settings />} />
            </Route>

            <Route
              path="*"
              element={
                <main className="app-content" style={{ padding: '60px 20px', textAlign: 'center' }}>
                  <RouteRobots content="noindex, nofollow" />
                  <h1>404</h1>
                  <p>Page not found.</p>
                  <Link to="/" style={{ display: 'inline-block', marginTop: '16px' }}>Back to Home</Link>
                </main>
              }
            />
          </Routes>
        </Suspense>
      </Router>
    </ToastProvider>
  );
}

export default App;