import React, { useContext, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Settings, LogOut, Cpu, MessageCircle } from 'lucide-react';
import { AuthProvider, AuthContext } from './AuthContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import JobDetail from './components/JobDetail';
import ProcessView from './components/ProcessView';
import AdminDashboard from './components/AdminDashboard';
import MessagesView from './components/MessagesView';

const PrivateRoute = ({ children }) => {
  const { user } = useContext(AuthContext);
  return user ? children : <Navigate to="/login" />;
};

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const [unreadCount, setUnreadCount] = useState(0);
  
  useEffect(() => {
    if (!user) return;
    
    const fetchUnread = async () => {
      try {
        const res = await fetch('/api/messages/unread-count', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUnreadCount(data.count);
        }
      } catch (err) {
        console.error("Failed to fetch unread count", err);
      }
    };
    
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000); // Check every 30s
    
    return () => clearInterval(interval);
  }, [user]);

  if (!user) return null;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <Cpu size={28} className="text-accent" />
        <span>MachineList</span>
      </Link>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <Link to="/messages" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', position: 'relative' }}>
            <MessageCircle size={16} /> Messages
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: '-5px', right: '-5px', 
                background: 'var(--error)', color: 'white', 
                borderRadius: '50%', width: '18px', height: '18px', 
                fontSize: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 'bold'
              }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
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
            <Route 
              path="/messages" 
              element={
                <PrivateRoute>
                  <MessagesView />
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
