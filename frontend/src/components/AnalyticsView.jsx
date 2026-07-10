import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../AuthContext';
import { 
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line
} from 'recharts';
import { Activity, Clock, AlertTriangle, CheckCircle } from 'lucide-react';

const COLORS = ['#f59e0b', '#3b82f6', '#10b981']; // Pending (Warning), In Progress (Accent), Completed (Success)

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

  if (loading) return <div style={{textAlign: 'center', padding: '3rem'}}>Loading Analytics...</div>;
  if (!stats) return null;

  // Formatting for Recharts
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
  const totalTime7Days = stats.biTrends?.reduce((acc, curr) => acc + curr.daily_time, 0) || 0;

  const sortedTasks = [...(stats.taskList || [])].sort((a, b) => {
    const nameA = a.assigned_to_username || 'zzz';
    const nameB = b.assigned_to_username || 'zzz';
    return nameA.localeCompare(nameB);
  });

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Header with Filter */}
      <div className="flex-between" style={{ alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Morning Briefing</h2>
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

      {/* KPIs */}
      <div className="grid-3">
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
            <Clock size={32} />
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Time Logged (Recent)</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalTime7Days} <span style={{fontSize: '1rem'}}>mins</span></div>
          </div>
        </div>
      </div>

      {/* Row 2: Status Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Jobs by Status</h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={jobPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                  {jobPieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Parts by Status</h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={partPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                  {partPieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: BI Trends & Bottlenecks */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Throughput Trend (Mins/Day)</h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.biTrends || []} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" tick={{fontSize: 12}} />
                <YAxis stroke="var(--text-muted)" tick={{fontSize: 12}} />
                <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                <Line type="monotone" dataKey="daily_time" stroke="var(--accent)" strokeWidth={3} dot={{r: 4, fill: 'var(--accent)'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Process Bottlenecks (Time Spent)</h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bottlenecks || []} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis type="number" stroke="var(--text-muted)" />
                <YAxis dataKey="name" type="category" stroke="var(--text-muted)" tick={{fontSize: 12}} width={100} />
                <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                <Bar dataKey="total_time" fill="var(--warning)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Task List */}
      <div className="glass-panel">
        <h3 style={{ marginBottom: '1rem' }}>Active Tasks (Sorted by Assigned Person)</h3>
        {sortedTasks.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No active tasks found.</div>
        ) : (
          <table className="glass-table">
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
              {sortedTasks.map((task, idx) => (
                <tr key={`${task.type}-${task.entity_id}-${idx}`}>
                  <td style={{ textTransform: 'capitalize' }}>
                    <span className="badge" style={{ background: 'rgba(255,255,255,0.1)' }}>{task.type}</span>
                  </td>
                  <td style={{ fontWeight: 500 }}>{task.title}</td>
                  <td>{task.assigned_to_username || <span style={{color: 'var(--text-muted)'}}>Unassigned</span>}</td>
                  <td>{task.due_date ? new Date(task.due_date).toLocaleDateString() : <span style={{color: 'var(--text-muted)'}}>N/A</span>}</td>
                  <td>
                    <span className={`badge badge-${(task.status || 'Pending').toLowerCase().replace(' ', '-')}`}>
                      {task.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
};

export default AnalyticsView;
