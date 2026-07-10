import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Settings, LogOut, Cpu } from 'lucide-react';
import { AuthProvider, AuthContext } from './AuthContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import JobDetail from './components/JobDetail';
import ProcessView from './components/ProcessView';
import AdminDashboard from './components/AdminDashboard';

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
      <div className="flex gap-4 items-center">
        {(user.role === 'admin' || user.role === 'manager') && (
          <Link to="/admin" className="btn btn-secondary">
            <Settings size={16} /> Admin
          </Link>
        )}
        <span className="text-muted">Logged in as {user.username} ({user.role})</span>
        <button onClick={logout} className="btn btn-secondary" title="Logout">
          <LogOut size={18} />
        </button>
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
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
