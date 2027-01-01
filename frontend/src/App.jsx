import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import './styles/variables.css';
import './styles/global.css';

// Lazy-load heavy routes
const Landing = lazy(() => import('./pages/Landing/Landing'));
const Login = lazy(() => import('./pages/Login/Login'));
const Signup = lazy(() => import('./pages/Signup/Signup'));
const Overview = lazy(() => import('./pages/Overview/Overview'));
const Transactions = lazy(() => import('./pages/Transactions/Transactions'));
const Analytics = lazy(() => import('./pages/Analytics/Analytics'));
const Import = lazy(() => import('./pages/Import/Import'));
const Settings = lazy(() => import('./pages/Settings/Settings'));

const ProtectedRoute = ({ children }) => {
  const user = localStorage.getItem('finset-user');
  useEffect(() => {
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';
    return () => robots.remove();
  }, []);
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <ToastProvider>
      <Router>
        <Suspense fallback={
          <div className="flex items-center justify-center min-h-screen">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        }>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Authenticated Routes (Protected) */}
            <Route path="/overview" element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <div className="app-content"><Overview /></div>
                </>
              </ProtectedRoute>
            } />
            <Route path="/transactions" element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <div className="app-content"><Transactions /></div>
                </>
              </ProtectedRoute>
            } />
            <Route path="/analytics" element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <div className="app-content"><Analytics /></div>
                </>
              </ProtectedRoute>
            } />
            <Route path="/import" element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <div className="app-content"><Import /></div>
                </>
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <div className="app-content"><Settings /></div>
                </>
              </ProtectedRoute>
            } />

            {/* 404 Page */}
            <Route path="*" element={
              <div className="flex flex-col items-center justify-center min-h-screen text-center px-4">
                <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
                <p className="text-xl text-gray-600 mb-8">Oops! Page not found.</p>
                <a href="/" className="bg-primary text-white px-6 py-3 rounded-md hover:opacity-90 transition-opacity">
                  Back to Home
                </a>
              </div>
            } />
          </Routes>
        </Suspense>
      </Router>
    </ToastProvider>
  );
}

export default App;
