import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../AuthContext';
import { Users, History, UserPlus, Shield, Trash2, Key } from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('users');
  
  // User Management State
  const [users, setUsers] = useState([]);
  const [showNewUserModal, setShowNewUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ username: '', password: '', role: 'machinist' });
  const [editUser, setEditUser] = useState(null);

  // Audit Logs State
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    if (activeTab === 'users' && user.role === 'admin') fetchUsers();
    if (activeTab === 'audit' && (user.role === 'admin' || user.role === 'manager')) fetchLogs();
  }, [activeTab]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) setUsers(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/audit_logs', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) setLogs(await res.json());
    } catch (e) { console.error(e); }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(newUser)
      });
      if (res.ok) {
        setNewUser({ username: '', password: '', role: 'machinist' });
        setShowNewUserModal(false);
        fetchUsers();
      }
    } catch (e) { console.error(e); }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      const payload = { role: editUser.role };
      if (editUser.newPassword) {
        payload.password = editUser.newPassword;
      }
      const res = await fetch(`/api/users/${editUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setEditUser(null);
        fetchUsers();
      }
    } catch (e) { console.error(e); }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) fetchUsers();
    } catch (e) { console.error(e); }
  };

  if (user.role !== 'admin' && user.role !== 'manager') {
    return <div className="card">You do not have permission to view this page.</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>{user.role === 'admin' ? 'Admin Panel' : 'Audit Logs'}</h1>
      </header>

      <div className="filter-bar">
        {user.role === 'admin' && (
          <button 
            className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} /> Manage Users
          </button>
        )}
        <button 
          className={`btn ${activeTab === 'audit' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('audit')}
        >
          <History size={16} /> Audit Logs
        </button>
      </div>

      {activeTab === 'users' && user.role === 'admin' && (
        <div className="card">
          <div className="flex-between">
            <h2>User Accounts</h2>
            <button className="btn" onClick={() => setShowNewUserModal(true)}>
              <UserPlus size={18} /> Add New User
            </button>
          </div>
          <div className="glass-table-container mt-4">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.username}</td>
                    <td>
                      <span className={`status-badge status-${u.role === 'admin' ? 'completed' : u.role === 'manager' ? 'in-progress' : 'pending'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-secondary" onClick={() => setEditUser(u)}>Edit</button>
                        {u.id !== user.id && (
                          <button className="btn btn-secondary" onClick={() => handleDeleteUser(u.id)} style={{ color: 'var(--error)' }}>
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add New User Modal */}
      {showNewUserModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3>Add New User</h3>
              <button onClick={() => setShowNewUserModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
              <div className="form-group">
                <label>Username</label>
                <input 
                  type="text" 
                  required 
                  className="form-control"
                  value={newUser.username}
                  onChange={e => setNewUser({...newUser, username: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Role</label>
                <select 
                  className="form-control"
                  value={newUser.role}
                  onChange={e => setNewUser({...newUser, role: e.target.value})}
                >
                  <option value="machinist">Machinist</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="form-group">
                <label>Password</label>
                <input 
                  type="password" 
                  required
                  className="form-control"
                  value={newUser.password}
                  onChange={e => setNewUser({...newUser, password: e.target.value})}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowNewUserModal(false)}>Cancel</button>
                <button type="submit" className="btn">Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3>Edit User: {editUser.username}</h3>
              <button onClick={() => setEditUser(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleUpdateUser} className="flex flex-col gap-4">
              <div className="form-group">
                <label>Role</label>
                <select 
                  className="form-control"
                  value={editUser.role}
                  onChange={e => setEditUser({...editUser, role: e.target.value})}
                >
                  <option value="machinist">Machinist</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="form-group">
                <label>New Password (Optional)</label>
                <input 
                  type="password" 
                  className="form-control"
                  value={editUser.newPassword || ''}
                  onChange={e => setEditUser({...editUser, newPassword: e.target.value})}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
                <button type="submit" className="btn">Update User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="card">
          <h2>Audit Logs</h2>
          <div className="glass-table-container mt-4">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity Type</th>
                  <th>Entity ID</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id}>
                    <td>{new Date(log.created_at || log.timestamp).toLocaleString()}</td>
                    <td>{log.username}</td>
                    <td><span className="text-accent">{log.action}</span></td>
                    <td>{log.entity_type}</td>
                    <td>#{log.entity_id}</td>
                    <td style={{ fontSize: '0.8rem', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
