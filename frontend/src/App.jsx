import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, Outlet } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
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
  // Single-user no-auth mode: hydrate from localStorage immediately, no blocking screen
  const cachedUser = localStorage.getItem('finset-user');
  const cachedTheme = localStorage.getItem('finset-theme');

  // Apply cached theme immediately on mount
  useEffect(() => {
    if (cachedTheme) {
      document.documentElement.dataset.theme = cachedTheme;
    }
  }, [cachedTheme]);

  const user = cachedUser ? JSON.parse(cachedUser) : {
    displayName: 'Prince',
    username: 'Prince'
  };

  // Always remain authenticated in single-user mode
  // No "Checking your sign-in..." blocking screen
  // Data hydrated immediately from localStorage above

  return (
    <>
      <RouteRobots content="noindex, nofollow" />
      <Navbar user={user} />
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