import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Settings, LogOut, Cpu } from 'lucide-react';
import { AuthProvider, AuthContext } from './AuthContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import JobDetail from './components/JobDetail';
import ProcessView from './components/ProcessView';
import AdminDashboard from './components/AdminDashboard';
import ChatWidget from './components/ChatWidget';

const PrivateRoute = ({ children }) => {
  const { user } = useContext(AuthContext);
  return user ? children : <Navigate to="/login" />;
};

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);

  if (!user) return null;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <Cpu size={28} className="text-accent" />
        <span>MachineList</span>
      </Link>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {(user.role === 'admin' || user.role === 'manager') && (
            <Link to="/admin" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem' }}>
              <Settings size={16} /> Admin
            </Link>
          )}
          <button onClick={logout} className="btn btn-secondary" title="Logout" style={{ padding: '0.4rem 0.8rem' }}>
            <LogOut size={18} /> Logout
          </button>
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Logged in as <strong style={{ color: 'var(--text-color)' }}>{user.username}</strong> ({user.role})
        </span>
      </div>
    </nav>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app-container">
          <Navbar />
          <ChatWidget />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route 
              path="/" 
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/job/:id" 
              element={
                <PrivateRoute>
                  <JobDetail />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/process/:id" 
              element={
                <PrivateRoute>
                  <ProcessView />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin" 
              element={
                <PrivateRoute>
                  <AdminDashboard />
                </PrivateRoute>
              } 
            />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
