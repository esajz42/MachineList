import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../AuthContext';
import { 
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer
} from 'recharts';
import { Activity, CheckCircle, Calendar, AlertCircle, Package } from 'lucide-react';

const COLORS = ['#f59e0b', '#3b82f6', '#10b981']; // Pending, In Progress, Completed

const AnalyticsView = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userFilter, setUserFilter] = useState('');
  const [usersList, setUsersList] = useState([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchStats();
  }, [userFilter]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users/list', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
      if (res.ok) setUsersList(await res.json());
    } catch (err) { console.error(err); }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const query = userFilter ? `?assigned_to=${userFilter}` : '';
      const res = await fetch(`/api/stats${query}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setStats(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{textAlign: 'center', padding: '3rem'}}>Loading Briefing...</div>;
  if (!stats) return null;

  const formatPieData = (data) => {
    if (!data || data.length === 0) return [];
    const statusMap = { 'Pending': 0, 'In Progress': 1, 'Completed': 2 };
    return data.sort((a, b) => statusMap[a.status] - statusMap[b.status]).map(d => ({
      name: d.status,
      value: d.count
    }));
  };

  const jobPieData = formatPieData(stats.jobStatus);
  const partPieData = formatPieData(stats.partStatus);
  
  const totalJobs = stats.jobStatus?.reduce((acc, curr) => acc + curr.count, 0) || 0;
  const totalParts = stats.partStatus?.reduce((acc, curr) => acc + curr.count, 0) || 0;

  // Grouping tasks by due date
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(now);
  endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay())); 
  
  const overdue = [];
  const dueToday = [];
  const dueThisWeek = [];
  const dueLater = [];

  (stats.taskList || []).forEach(task => {
    if (!task.due_date) {
      dueLater.push(task);
      return;
    }
    const due = new Date(task.due_date);
    due.setHours(0, 0, 0, 0);
    
    if (due < now) overdue.push(task);
    else if (due.getTime() === now.getTime()) dueToday.push(task);
    else if (due <= endOfWeek) dueThisWeek.push(task);
    else dueLater.push(task);
  });

  const renderTaskTable = (tasks, title, icon, emptyMsg, colorClass) => (
    <div className="glass-panel" style={{ marginBottom: '1.5rem', borderLeft: `4px solid ${colorClass}` }}>
      <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {icon} {title} ({tasks.length})
      </h3>
      {tasks.length === 0 ? (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', padding: '1rem 0' }}>{emptyMsg}</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="glass-table" style={{ fontSize: '0.9rem' }}>
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>Assigned To</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task, idx) => (
                <tr key={`${task.type}-${task.entity_id}-${idx}`}>
                  <td style={{ textTransform: 'capitalize' }}>
                    <span className="badge" style={{ background: 'rgba(255,255,255,0.1)' }}>{task.type}</span>
                  </td>
                  <td style={{ fontWeight: 500 }}>{task.title}</td>
                  <td>{task.assigned_to_username || <span style={{color: 'var(--text-muted)'}}>Unassigned</span>}</td>
                  <td>{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}</td>
                  <td>
                    <span className={`badge badge-${(task.status || 'Pending').toLowerCase().replace(' ', '-')}`}>
                      {task.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Header with Filter */}
      <div className="flex-between" style={{ alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Morning Briefing Planner</h2>
        <select 
          value={userFilter} 
          onChange={(e) => setUserFilter(e.target.value)}
          style={{ width: 'auto', marginBottom: 0, padding: '0.5rem 1rem' }}
        >
          <option value="">All Users (Company Wide)</option>
          {usersList.map(u => (
            <option key={u.id} value={u.id}>{u.username}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(59, 130, 246, 0.2)', borderRadius: '12px', color: 'var(--accent)' }}>
            <Activity size={32} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Total Active Jobs</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalJobs}</div>
          </div>
        </div>
        
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.2)', borderRadius: '12px', color: 'var(--success)' }}>
            <CheckCircle size={32} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Total Tracked Parts</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalParts}</div>
          </div>
        </div>
        
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(245, 158, 11, 0.2)', borderRadius: '12px', color: 'var(--warning)' }}>
            <Package size={32} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Pending Materials</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.totalPendingMaterials || 0}</div>
          </div>
        </div>
      </div>

      {/* Task Planner */}
      <div>
        {renderTaskTable(overdue, "Overdue Action Items", <AlertCircle size={20} color="var(--error)" />, "No overdue tasks!", "var(--error)")}
        {renderTaskTable(dueToday, "Due Today", <Calendar size={20} color="var(--warning)" />, "Nothing due today.", "var(--warning)")}
        {renderTaskTable(dueThisWeek, "Due This Week", <Calendar size={20} color="var(--accent)" />, "Nothing else due this week.", "var(--accent)")}
        {renderTaskTable(dueLater, "Upcoming / Unscheduled", <Calendar size={20} color="var(--text-muted)" />, "No upcoming tasks.", "var(--text-muted)")}
      </div>

    </div>
  );
};

export default AnalyticsView;
