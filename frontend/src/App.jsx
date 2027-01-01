import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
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

function PrivateShell({ children }) {
  const [authState, setAuthState] = useState('checking');
  const [authError, setAuthError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    fetchProfile()
      .then(({ user }) => {
        localStorage.setItem('finset-user', JSON.stringify(user));
        if (active) setAuthState('authenticated');
      })
      .catch((error) => {
        if (error.status === 401) localStorage.removeItem('finset-user');
        if (active) {
          setAuthError(error.message || 'Could not verify your session.');
          setAuthState(error.status === 401 ? 'unauthenticated' : 'error');
        }
      });

    return () => { active = false; };
  }, [retry]);

  if (authState === 'checking') {
    return <main className="app-content" role="status" aria-busy="true">Checking your sign-in…</main>;
  }
  if (authState === 'unauthenticated') return <Navigate to="/login" replace />;
  if (authState === 'error') {
    return (
      <main className="app-content" role="alert">
        <h1>Could not verify your sign-in</h1>
        <p>{authError}</p>
        <button type="button" onClick={() => { setAuthState('checking'); setRetry((value) => value + 1); }}>Try again</button>
        {' '}<Link to="/login">Go to sign in</Link>
      </main>
    );
  }

  return (
    <>
      <RouteRobots content="noindex, nofollow" />
      <Navbar />
      <div className="app-content">{children}</div>
    </>
  );
}

function App() {
  return (
    <ToastProvider>
      <Router>
        <Suspense fallback={<div role="status" aria-busy="true">Loading Finset...</div>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/" element={<Navigate to="/overview" replace />} />
            <Route path="/overview" element={<PrivateShell><Overview /></PrivateShell>} />
            <Route path="/transactions" element={<PrivateShell><Transactions /></PrivateShell>} />
            <Route path="/analytics" element={<PrivateShell><Analytics /></PrivateShell>} />
            <Route path="/import" element={<PrivateShell><Import /></PrivateShell>} />
            <Route path="/settings" element={<PrivateShell><Settings /></PrivateShell>} />

            <Route
              path="*"
              element={
                <main className="app-content">
                  <RouteRobots content="noindex, nofollow" />
                  <h1>404</h1>
                  <p>Page not found.</p>
                  <Link to="/">Back to Home</Link>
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