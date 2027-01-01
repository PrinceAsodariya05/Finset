import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, Outlet } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { fetchProfile } from './services/api';
import Navbar from './components/Navbar';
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
  const cachedUser = localStorage.getItem('finset-user');
  const [user, setUser] = useState(cachedUser ? JSON.parse(cachedUser) : null);
  const [authState, setAuthState] = useState(cachedUser ? 'authenticated' : 'checking');
  const [isColdStarting, setIsColdStarting] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const handleSlow = () => setIsColdStarting(true);
    const handleComplete = () => setIsColdStarting(false);
    window.addEventListener('finset:slow-request', handleSlow);
    window.addEventListener('finset:request-complete', handleComplete);
    return () => {
      window.removeEventListener('finset:slow-request', handleSlow);
      window.removeEventListener('finset:request-complete', handleComplete);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchProfile()
      .then(({ user }) => {
        if (active) {
          localStorage.setItem('finset-user', JSON.stringify(user));
          setUser(user);
          setAuthState('authenticated');
          setIsColdStarting(false);
        }
      })
      .catch(() => {
        if (active) {
          // If unauthenticated or network error, if we have cached user, remain authenticated with cached data
          if (!cachedUser) {
            localStorage.removeItem('finset-user');
            setUser(null);
            setAuthState('unauthenticated');
          } else {
            setAuthState('authenticated');
          }
          setIsColdStarting(false);
        }
      });
    return () => { active = false; };
  }, [retryKey, cachedUser]);

  if (authState === 'checking' && !user) {
    return (
      <main className="app-content" role="status" aria-busy="true" style={{ display: 'grid', placeItems: 'center', padding: '40px' }}>
        <div style={{ textAlign: 'center', display: 'grid', gap: '12px' }}>
          <div className="spinner" style={{ margin: '0 auto' }} />
          <p style={{ color: 'var(--app-muted)' }}>Loading Finset…</p>
          {isColdStarting && (
            <div style={{ background: 'var(--app-panel)', border: '1px solid var(--app-border)', padding: '12px 20px', borderRadius: '12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 4px 12px rgba(0,0,0,.08)' }}>
              <span>Server waking up from free-tier cold start…</span>
              <button onClick={() => setRetryKey(k => k + 1)} style={{ background: 'var(--accent)', color: '#fff', padding: '4px 10px', borderRadius: '6px', fontSize: '12px' }}>Retry</button>
            </div>
          )}
        </div>
      </main>
    );
  }
  if (authState === 'unauthenticated') return <Navigate to="/login" replace />;

  return (
    <>
      <RouteRobots content="noindex, nofollow" />
      <Navbar />
      <div className="app-content">
        {isColdStarting && (
          <aside role="status" aria-label="Cold start notice" style={{ position: 'sticky', top: '68px', zIndex: 35, background: 'var(--app-panel)', borderBottom: '1px solid var(--app-border)', padding: '8px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', boxShadow: '0 2px 8px rgba(0,0,0,.04)' }}>
            <span style={{ color: 'var(--app-muted)' }}>Render server waking up (cold start can take up to 30s)…</span>
            <button onClick={() => setRetryKey(k => k + 1)} style={{ background: 'var(--accent)', color: '#fff', padding: '4px 12px', borderRadius: '6px', fontSize: '12px' }}>Retry request</button>
          </aside>
        )}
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