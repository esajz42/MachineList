import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../AuthContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import { Activity, Users, Settings, Target, Truck } from 'lucide-react';

const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#8b5cf6'];

const BIDashboard = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Default to last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const [dateRange, setDateRange] = useState({
    start_date: thirtyDaysAgo.toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchBIStats();
  }, [dateRange]);

  const fetchBIStats = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams(dateRange).toString();
      const res = await fetch(`/api/bi-stats?${query}`, {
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

  if (loading) return <div style={{textAlign: 'center', padding: '3rem'}}>Loading BI Dashboard...</div>;
  if (!stats) return null;

  const onTimeVal = stats.deliveryPerformance?.on_time || 0;
  const lateVal = stats.deliveryPerformance?.late || 0;
  const totalDeliveries = onTimeVal + lateVal;
  const onTimePercentage = totalDeliveries > 0 ? Math.round((onTimeVal / totalDeliveries) * 100) : 0;

  const deliveryPieData = [
    { name: 'On Time', value: onTimeVal, color: '#10b981' },
    { name: 'Late', value: lateVal, color: '#ef4444' }
  ].filter(d => d.value > 0);

  const processEfficiencyData = (stats.processEfficiency || []).map(p => ({
    name: p.process_type_name || 'Unknown',
    avg_time: Math.round(p.avg_time) || 0,
    total_remakes: p.total_remakes || 0
  })).sort((a, b) => b.avg_time - a.avg_time); // Sort highest time first

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Header & Date Picker */}
      <div className="flex-between" style={{ alignItems: 'flex-end' }}>
        <div>
          <h2 style={{ margin: 0 }}>Business Intelligence</h2>
          <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>Performance and Efficiency Metrics</p>
        </div>
        
        <div className="glass-panel" style={{ display: 'flex', gap: '1rem', alignItems: 'center', padding: '0.5rem 1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Start Date</label>
            <input 
              type="date" 
              value={dateRange.start_date} 
              onChange={e => setDateRange({...dateRange, start_date: e.target.value})}
              style={{ padding: '0.25rem', margin: 0, width: '130px', background: 'transparent' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>End Date</label>
            <input 
              type="date" 
              value={dateRange.end_date} 
              onChange={e => setDateRange({...dateRange, end_date: e.target.value})}
              style={{ padding: '0.25rem', margin: 0, width: '130px', background: 'transparent' }}
            />
          </div>
        </div>
      </div>

      {/* Row 1: High Level Delivery & Throughput */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem' }}>
        
        {/* Delivery Performance KPI */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Target size={18} color="var(--accent)" /> Delivery Performance
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flex: 1 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '3rem', fontWeight: 'bold', color: onTimePercentage >= 90 ? 'var(--success)' : (onTimePercentage >= 75 ? 'var(--warning)' : 'var(--error)') }}>
                {onTimePercentage}%
              </div>
              <div style={{ color: 'var(--text-muted)' }}>On-Time Completion Rate</div>
              <div style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>{onTimeVal}</span> On Time <br/>
                <span style={{ color: 'var(--error)', fontWeight: 'bold' }}>{lateVal}</span> Late
              </div>
            </div>
            {totalDeliveries > 0 && (
              <div style={{ width: '150px', height: '150px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={deliveryPieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={2} dataKey="value">
                      {deliveryPieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Throughput Trend */}
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={18} color="var(--accent)" /> Shop Throughput (Time Logged)
          </h3>
          <div style={{ height: '220px' }}>
            {stats.biTrends?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.biTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="date" stroke="var(--text-muted)" tick={{fontSize: 10}} />
                  <YAxis stroke="var(--text-muted)" tick={{fontSize: 10}} />
                  <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="daily_time" name="Minutes Logged" stroke="var(--accent)" strokeWidth={3} dot={{r: 4, fill: 'var(--accent)'}} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No time logged in this period.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Row 2: Efficiency Details */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        
        {/* Worker Efficiency Table */}
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={18} color="var(--accent)" /> Worker Efficiency
          </h3>
          {stats.workerEfficiency?.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="glass-table" style={{ fontSize: '0.9rem' }}>
                <thead>
                  <tr>
                    <th>Machinist</th>
                    <th>Tasks Completed</th>
                    <th>Time Logged (mins)</th>
                    <th>Total Remakes</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.workerEfficiency.map((w, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 500 }}>{w.username}</td>
                      <td>{w.tasks_completed}</td>
                      <td>{w.total_time || 0}</td>
                      <td>
                        {w.total_remakes > 0 ? (
                          <span style={{ color: 'var(--error)', fontWeight: 'bold' }}>{w.total_remakes}</span>
                        ) : (
                          <span style={{ color: 'var(--success)' }}>0</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No completed processes in this period to analyze.
            </div>
          )}
        </div>

        {/* Process Efficiency / Bottlenecks */}
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Settings size={18} color="var(--accent)" /> Process Bottlenecks (Avg Time)
          </h3>
          <div style={{ height: '300px' }}>
            {processEfficiencyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={processEfficiencyData} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis type="number" stroke="var(--text-muted)" />
                  <YAxis dataKey="name" type="category" stroke="var(--text-muted)" tick={{fontSize: 11}} width={120} />
                  <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                  <Bar dataKey="avg_time" name="Avg Minutes" fill="var(--warning)" radius={[0, 4, 4, 0]}>
                    {processEfficiencyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No completed processes in this period to analyze.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Row 3: Vendors & Materials */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        
        {/* Vendor Costs Table */}
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Truck size={18} color="var(--accent)" /> Vendor Material Costs & Performance
          </h3>
          {stats.vendorPerformance?.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="glass-table" style={{ fontSize: '0.9rem' }}>
                <thead>
                  <tr>
                    <th>Vendor</th>
                    <th>Total Spend</th>
                    <th>On-Time Deliveries</th>
                    <th>Late Deliveries</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.vendorPerformance.map((v, idx) => {
                    const totalDeliveries = (v.on_time || 0) + (v.late || 0);
                    const onTimePct = totalDeliveries > 0 ? Math.round(((v.on_time || 0) / totalDeliveries) * 100) : 0;
                    return (
                      <tr key={idx}>
                        <td style={{ fontWeight: 500 }}>{v.vendor_name || 'Unknown'}</td>
                        <td>${(v.total_cost || 0).toFixed(2)}</td>
                        <td>
                          {v.on_time || 0} 
                          {totalDeliveries > 0 && <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem', fontSize: '0.75rem' }}>({onTimePct}%)</span>}
                        </td>
                        <td>
                          {v.late > 0 ? (
                            <span style={{ color: 'var(--error)', fontWeight: 'bold' }}>{v.late}</span>
                          ) : (
                            <span style={{ color: 'var(--success)' }}>0</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No material orders found in this period.
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default BIDashboard;
