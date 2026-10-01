import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { Plus, Briefcase, Clock, Settings, BarChart2, ChevronDown, ChevronRight, Grid, List, Users, User, Target } from 'lucide-react';
import AnalyticsView from './AnalyticsView';
import BIDashboard from './BIDashboard';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('jobs'); // 'analytics', 'jobs', or 'parts'
  const [statusFilter, setStatusFilter] = useState('active'); // active, completed, all, Quoting, Pending, In Progress, Completed
  const [userFilter, setUserFilter] = useState('');
  const [sortMode, setSortMode] = useState('newest'); // 'newest', 'due_date'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'table'
  const [expandedJobs, setExpandedJobs] = useState({});
  
  const [jobs, setJobs] = useState([]);
  const [parts, setParts] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [processTypes, setProcessTypes] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewJobModal, setShowNewJobModal] = useState(false);
  const { user } = useContext(AuthContext);

  const [newJob, setNewJob] = useState({ name: '', customer_id: '', new_customer_name: '', due_date: '', assigned_to: '', notes: '', status: 'Quoting', quote_date: '', quote_number: '', po_date: '', job_materials: [] });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch users list once
      if (usersList.length === 0) {
        const usersRes = await fetch('/api/users/list', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (usersRes.ok) setUsersList(await usersRes.json());
      }
      
      if (customers.length === 0) {
        const custRes = await fetch('/api/customers', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (custRes.ok) setCustomers(await custRes.json());
      }
      if (materials.length === 0) {
        const matRes = await fetch('/api/materials', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (matRes.ok) setMaterials(await matRes.json());
      }
      if (processTypes.length === 0) {
        const pTypeRes = await fetch('/api/process-types', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (pTypeRes.ok) setProcessTypes(await pTypeRes.json());
      }
      if (vendors.length === 0) {
        const vRes = await fetch('/api/vendors', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (vRes.ok) setVendors(await vRes.json());
      }

      if (activeTab === 'jobs') {
        const res = await fetch('/api/jobs', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (res.ok) setJobs(await res.json());
      } else if (activeTab === 'parts') {
        const res = await fetch('/api/parts', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (res.ok) setParts(await res.json());
      } else if (activeTab === 'processes') {
        const res = await fetch('/api/processes', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (res.ok) setProcesses(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(newJob)
      });
      if (res.ok) {
        setShowNewJobModal(false);
        setNewJob({ name: '', customer_id: '', new_customer_name: '', due_date: '', assigned_to: '', notes: '', status: 'Quoting', job_materials: [] });
        if (activeTab === 'jobs') fetchData();
        // Refresh customers in case a new one was added
        const custRes = await fetch('/api/customers', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (custRes.ok) setCustomers(await custRes.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditCustomer = async (id, currentName) => {
    const newName = window.prompt("Enter new customer name:", currentName);
    if (!newName || newName === currentName) return;
    try {
      const res = await fetch(`/api/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.accessToken}` },
        body: JSON.stringify({ name: newName })
      });
      if (res.ok) {
        const custRes = await fetch('/api/customers', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (custRes.ok) setCustomers(await custRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleCreateNewCustomer = async () => {
    const newName = window.prompt("Enter new customer name:");
    if (!newName) return;
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.accessToken}` },
        body: JSON.stringify({ name: newName })
      });
      if (res.ok) {
        const custRes = await fetch('/api/customers', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (custRes.ok) setCustomers(await custRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteCustomer = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer? This might break existing jobs assigned to them if we don't have constraints set correctly.")) return;
    try {
      const res = await fetch(`/api/customers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setCustomers(customers.filter(c => c.id !== id));
      }
    } catch (err) { console.error(err); }
  };

  const handleCreateNewMaterial = async () => {
    const newName = window.prompt("Enter new material name:");
    if (!newName) return;
    try {
      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.accessToken}` },
        body: JSON.stringify({ name: newName })
      });
      if (res.ok) {
        const matRes = await fetch('/api/materials', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (matRes.ok) setMaterials(await matRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleEditMaterial = async (id, currentName) => {
    const newName = window.prompt("Enter new material name:", currentName);
    if (!newName || newName === currentName) return;
    try {
      const res = await fetch(`/api/materials/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.accessToken}` },
        body: JSON.stringify({ name: newName })
      });
      if (res.ok) {
        const matRes = await fetch('/api/materials', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (matRes.ok) setMaterials(await matRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteMaterial = async (id) => {
    if (!window.confirm("Are you sure you want to delete this material?")) return;
    try {
      const res = await fetch(`/api/materials/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setMaterials(materials.filter(c => c.id !== id));
      }
    } catch (err) { console.error(err); }
  };

  const handleCreateNewProcessType = async () => {
    const newName = window.prompt("Enter new process type name:");
    if (!newName) return;
    try {
      const res = await fetch('/api/process-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.accessToken}` },
        body: JSON.stringify({ name: newName })
      });
      if (res.ok) {
        const pRes = await fetch('/api/process-types', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (pRes.ok) setProcessTypes(await pRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleEditProcessType = async (id, currentName) => {
    const newName = window.prompt("Enter new process type name:", currentName);
    if (!newName || newName === currentName) return;
    try {
      const res = await fetch(`/api/process-types/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.accessToken}` },
        body: JSON.stringify({ name: newName })
      });
      if (res.ok) {
        const pRes = await fetch('/api/process-types', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (pRes.ok) setProcessTypes(await pRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteProcessType = async (id) => {
    if (!window.confirm("Are you sure you want to delete this process type?")) return;
    try {
      const res = await fetch(`/api/process-types/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setProcessTypes(processTypes.filter(c => c.id !== id));
      }
    } catch (err) { console.error(err); }
  };

  const getStatusBadgeClass = (status) => {
    if (status === 'Completed') return 'badge badge-completed';
    if (status === 'In Progress') return 'badge badge-in-progress';
    if (status === 'Quoting') return 'badge badge-quoting';
    return 'badge badge-pending';
  };

  const toggleJobExpanded = (jobId) => {
    setExpandedJobs(prev => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  const renderDueDateBadge = (dateString, status) => {
    if (!dateString) return <span style={{ color: 'var(--text-muted)' }}>N/A</span>;
    if (status === 'Completed') return <span style={{ color: 'var(--text-muted)' }}>{new Date(dateString).toLocaleDateString()}</span>;
    
    const due = new Date(dateString);
    const now = new Date();
    due.setHours(0,0,0,0);
    now.setHours(0,0,0,0);
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let text = '';
    let style = { padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' };
    
    if (diffDays < 0) {
      text = `${Math.abs(diffDays)} Day${Math.abs(diffDays) > 1 ? 's' : ''} Past Due!`;
      style = { ...style, background: 'rgba(239, 68, 68, 0.2)', color: 'var(--error)', border: '1px solid rgba(239, 68, 68, 0.3)' };
    } else if (diffDays === 0) {
      text = 'Due Today!';
      style = { ...style, background: 'rgba(245, 158, 11, 0.2)', color: 'var(--warning)', border: '1px solid rgba(245, 158, 11, 0.3)' };
    } else if (diffDays <= 2) {
      text = `Due in ${diffDays} Day${diffDays > 1 ? 's' : ''}`;
      style = { ...style, background: 'rgba(245, 158, 11, 0.2)', color: 'var(--warning)', border: '1px solid rgba(245, 158, 11, 0.3)' };
    } else {
      text = `Due in ${diffDays} Days`;
      style = { ...style, background: 'rgba(16, 185, 129, 0.2)', color: 'var(--success)', border: '1px solid rgba(16, 185, 129, 0.3)' };
    }
    
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start' }}>
        <span style={{ fontWeight: 500, color: 'var(--text-main)' }}>{new Date(dateString).toLocaleDateString()}</span>
        <span style={style}>{text}</span>
      </div>
    );
  };

  // Filter Data
  const filterData = (item) => {
    let statusMatch = true;
    if (statusFilter === 'active') statusMatch = item.status !== 'Completed';
    else if (statusFilter === 'completed') statusMatch = item.status === 'Completed';
    else if (statusFilter !== 'all') statusMatch = item.status === statusFilter;

    let userMatch = true;
    if (userFilter) userMatch = String(item.assigned_to) === String(userFilter);

    return statusMatch && userMatch;
  };

  const sortData = (data) => {
    return [...data].sort((a, b) => {
      if (sortMode === 'due_date') {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date) - new Date(b.due_date);
      }
      if (sortMode === 'assigned_to') {
        const nameA = a.assigned_to_username || 'zzz';
        const nameB = b.assigned_to_username || 'zzz';
        return nameA.localeCompare(nameB);
      }
      return b.id - a.id; 
    });
  };

  const filteredJobs = jobs.filter(filterData);
  const sortedJobs = sortData(filteredJobs);
  
  const filteredParts = parts.filter(filterData);
  const sortedParts = sortData(filteredParts);

  const filteredProcesses = processes.filter(filterData);
  const sortedProcesses = sortData(filteredProcesses);

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2.5rem', gap: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
          
          {/* Group 1: Analytics */}
          <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '8px' }}>
            <button 
              className={`btn ${activeTab === 'analytics' ? '' : 'btn-secondary'}`}
              onClick={() => setActiveTab('analytics')}
            >
              <BarChart2 size={18} /> Morning Briefing
            </button>
            
            {(user.role === 'manager' || user.role === 'admin') && (
              <button 
                className={`btn ${activeTab === 'bi' ? '' : 'btn-secondary'}`}
                onClick={() => setActiveTab('bi')}
              >
                <Target size={18} /> BI Dashboard
              </button>
            )}
          </div>

          {/* Group 2: Core Entities */}
          <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '8px' }}>
            <button className={`btn ${activeTab === 'jobs' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('jobs')}>
              <Briefcase size={18} /> Jobs
            </button>
            <button className={`btn ${activeTab === 'parts' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('parts')}>
              <Settings size={18} /> Parts
            </button>
            <button className={`btn ${activeTab === 'processes' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('processes')}>
              <Grid size={18} /> Processes
            </button>
          </div>

          {/* Group 3: Catalogs / Admin */}
          {user.role === 'admin' && (
            <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '8px' }}>
              <button className={`btn ${activeTab === 'customers' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('customers')}>
                <Users size={18} /> Customers
              </button>
              <button className={`btn ${activeTab === 'materials' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('materials')}>
                Materials
              </button>
              <button className={`btn ${activeTab === 'process_types' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('process_types')}>
                Process Types
              </button>
            </div>
          )}
        </div>
        
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
          {activeTab !== 'analytics' && activeTab !== 'customers' && (
            <>
              <select 
                value={statusFilter} 
                onChange={e => setStatusFilter(e.target.value)}
                style={{ width: 'auto', marginBottom: 0, padding: '0.5rem 1rem' }}
              >
                <option value="active">Active Only</option>
                <option value="completed">Past/Completed Only</option>
                <option value="all">View All Statuses</option>
                <option value="Quoting">Quoting Only</option>
                <option value="Pending">Pending Only</option>
                <option value="In Progress">In Progress Only</option>
              </select>

              <select 
                value={userFilter} 
                onChange={e => setUserFilter(e.target.value)}
                style={{ width: 'auto', marginBottom: 0, padding: '0.5rem 1rem' }}
              >
                <option value="">All Users</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
              
              <select 
                value={sortMode} 
                onChange={e => setSortMode(e.target.value)}
                style={{ width: 'auto', marginBottom: 0, padding: '0.5rem 1rem' }}
              >
                <option value="newest">Sort by Newest</option>
                <option value="due_date">Sort by Days Until Due</option>
                <option value="assigned_to">Sort by Assigned Person</option>
              </select>
              
              <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '0.25rem' }}>
                <button 
                  onClick={() => setViewMode('grid')}
                  style={{ background: viewMode === 'grid' ? 'var(--accent)' : 'transparent', border: 'none', color: 'white', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }}
                >
                  <Grid size={18} />
                </button>
                <button 
                  onClick={() => setViewMode('table')}
                  style={{ background: viewMode === 'table' ? 'var(--accent)' : 'transparent', border: 'none', color: 'white', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }}
                >
                  <List size={18} />
                </button>
              </div>
            </>
          )}

          {(user.role === 'manager' || user.role === 'admin') && activeTab === 'jobs' && (
            <button className="btn" onClick={() => setShowNewJobModal(true)}>
              <Plus size={18} /> New Job
            </button>
          )}
          {user.role === 'admin' && activeTab === 'customers' && (
            <button className="btn" onClick={handleCreateNewCustomer}>
              <Plus size={18} /> New Customer
            </button>
          )}
          {user.role === 'admin' && activeTab === 'materials' && (
            <button className="btn" onClick={handleCreateNewMaterial}>
              <Plus size={18} /> New Material
            </button>
          )}
          {user.role === 'admin' && activeTab === 'process_types' && (
            <button className="btn" onClick={handleCreateNewProcessType}>
              <Plus size={18} /> New Process Type
            </button>
          )}
        </div>
      </div>

      {loading && activeTab !== 'analytics' && activeTab !== 'bi' ? (
        <div style={{textAlign: 'center', marginTop: '3rem'}}>Loading...</div>
      ) : activeTab === 'analytics' ? (
        <AnalyticsView />
      ) : activeTab === 'bi' && (user.role === 'admin' || user.role === 'manager') ? (
        <BIDashboard />
      ) : activeTab === 'jobs' ? (
        // JOBS VIEW
        filteredJobs.length === 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
            <Briefcase size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
            <h3>No jobs found</h3>
            <p style={{ color: 'var(--text-muted)' }}>Try changing your filter settings or create a new job.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid-3">
            {sortedJobs.map(job => (
              <Link to={`/job/${job.id}`} key={job.id}>
                <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <div className="flex-between" style={{ marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0 }}>{job.name}</h3>
                    <span className={getStatusBadgeClass(job.status)}>{job.status}</span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <User size={14} /> {job.customer_id ? `Customer #${job.customer_id}` : 'No Customer'}
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <User size={14} style={{ color: 'var(--accent)' }} /> Assigned: {job.assigned_to_username ? <span className="badge" style={{background: 'rgba(255,255,255,0.1)', color: '#fff'}}>{job.assigned_to_username}</span> : 'Unassigned'}
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <Clock size={14} style={{ marginTop: '0.2rem' }} /> 
                    {renderDueDateBadge(job.due_date, job.status)}
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                    Parts: {job.parts?.length || 0}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: 'var(--glass-border)' }}>
                    <span style={{ color: 'var(--accent)', fontSize: '0.875rem', fontWeight: 500 }}>View Details &rarr;</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          // EXPANDABLE TABLE VIEW
          <table className="glass-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}></th>
                <th>Job Name</th>
                <th>Customer</th>
                <th>Assigned To</th>
                <th>Due Date</th>
                <th>Parts count</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedJobs.map(job => (
                <React.Fragment key={job.id}>
                  <tr className={expandedJobs[job.id] ? 'expanded-row' : ''} style={{ cursor: 'pointer' }} onClick={() => toggleJobExpanded(job.id)}>
                    <td>
                      {expandedJobs[job.id] ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </td>
                    <td style={{ fontWeight: 500 }}>{job.name}</td>
                    <td>{job.customer_id ? `Customer #${job.customer_id}` : ''}</td>
                    <td>{job.assigned_to_username ? <span className="badge" style={{background: 'rgba(255,255,255,0.1)'}}>{job.assigned_to_username}</span> : <span style={{color: 'var(--text-muted)'}}>Unassigned</span>}</td>
                    <td>{renderDueDateBadge(job.due_date, job.status)}</td>
                    <td>{job.parts?.length || 0}</td>
                    <td><span className={getStatusBadgeClass(job.status)}>{job.status}</span></td>
                    <td>
                      <Link to={`/job/${job.id}`} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }} onClick={e => e.stopPropagation()}>
                        Open Job
                      </Link>
                    </td>
                  </tr>
                  {expandedJobs[job.id] && (
                    <tr style={{ background: 'rgba(0,0,0,0.1)' }}>
                      <td></td>
                      <td colSpan="6" style={{ padding: '1.5rem 2rem' }}>
                        {job.parts?.length > 0 ? (
                          <table className="sub-table">
                            <thead>
                              <tr>
                                <th>Part #</th>
                                <th>Description</th>
                                <th>Qty</th>
                                <th>Material</th>
                                <th>Assigned To</th>
                                <th>Status</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {job.parts.map(p => (
                                <tr key={p.id}>
                                  <td>{p.part_number}</td>
                                  <td>{p.description}</td>
                                  <td>{p.quantity}</td>
                                  <td>{p.material_name || 'None'}</td>
                                  <td>{p.assigned_to_username ? <span className="badge" style={{background: 'rgba(255,255,255,0.1)'}}>{p.assigned_to_username}</span> : <span style={{color: 'var(--text-muted)'}}>-</span>}</td>
                                  <td><span className={getStatusBadgeClass(p.status)}>{p.status}</span></td>
                                  <td>
                                    <Link to={`/process/${p.id}`} style={{ color: 'var(--accent)' }}>View Processes &rarr;</Link>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No parts defined for this job yet.</div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )
      ) : activeTab === 'parts' ? (
        // PARTS VIEW
        filteredParts.length === 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
            <Settings size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
            <h3>No parts found</h3>
            <p style={{ color: 'var(--text-muted)' }}>Try changing your filter settings or create a new job with parts.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid-3">
            {sortedParts.map(part => (
              <Link to={`/process/${part.id}`} key={part.id}>
                <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <div className="flex-between" style={{ marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0 }}>{part.part_number}</h3>
                    <span className={getStatusBadgeClass(part.status)}>{part.status}</span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Briefcase size={14} /> Job: {part.job_name}
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                    {part.description}
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    <div><strong>Qty:</strong> {part.quantity}</div>
                    <div><strong>Material:</strong> {part.material_name || 'None'}</div>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: 'var(--glass-border)' }}>
                    <span style={{ color: 'var(--accent)', fontSize: '0.875rem', fontWeight: 500 }}>View Processes &rarr;</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <table className="glass-table">
            <thead>
              <tr>
                <th>Part Number</th>
                <th>Job</th>
                <th>Description</th>
                <th>Quantity</th>
                <th>Material</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedParts.map(part => (
                <tr key={part.id}>
                  <td style={{ fontWeight: 500 }}>{part.part_number}</td>
                  <td>{part.job_name}</td>
                  <td>{part.description}</td>
                  <td>{part.quantity}</td>
                  <td>{part.material_name || 'None'}</td>
                  <td><span className={getStatusBadgeClass(part.status)}>{part.status}</span></td>
                  <td>
                    <Link to={`/process/${part.id}`} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
                      Processes &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : activeTab === 'processes' ? (
        // PROCESSES VIEW
        filteredProcesses.length === 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
            <Grid size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
            <h3>No processes found</h3>
            <p style={{ color: 'var(--text-muted)' }}>No processes match your filter.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid-3">
            {sortedProcesses.map(proc => (
              <Link to={`/process/${proc.part_id}`} key={proc.id}>
                <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <div className="flex-between" style={{ marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0 }}>{proc.name} {proc.process_type_name && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>({proc.process_type_name})</span>}</h3>
                    <span className={getStatusBadgeClass(proc.status)}>{proc.status}</span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '1rem', flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <Briefcase size={16} /> <span>{proc.job_name} &rarr; {proc.part_number}</span>
                    </div>
                  </div>
                  <div className="flex-between" style={{ borderTop: 'var(--glass-border)', paddingTop: '1rem', marginTop: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div className="avatar">{proc.assigned_to_username ? proc.assigned_to_username.charAt(0).toUpperCase() : '?'}</div>
                      <span style={{ fontSize: '0.8rem' }}>{proc.assigned_to_username || 'Unassigned'}</span>
                    </div>
                    {renderDueDateBadge(proc.due_date, proc.status)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <table className="glass-table">
            <thead>
              <tr>
                <th>Process</th>
                <th>Part</th>
                <th>Job</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedProcesses.map(proc => (
                <tr key={proc.id}>
                  <td style={{ fontWeight: 500 }}>{proc.name} {proc.process_type_name && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>({proc.process_type_name})</span>}</td>
                  <td>{proc.part_number}</td>
                  <td>{proc.job_name}</td>
                  <td>{proc.assigned_to_username || <span style={{color: 'var(--text-muted)'}}>Unassigned</span>}</td>
                  <td><span className={getStatusBadgeClass(proc.status)}>{proc.status}</span></td>
                  <td>
                    <Link to={`/process/${proc.part_id}`} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
                      View &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : activeTab === 'customers' && user.role === 'admin' ? (
        <div className="glass-panel" style={{ padding: '1rem' }}>
          <table className="glass-table">
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Name</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>#{c.id}</td>
                  <td>{c.name}</td>
                  <td>{new Date(c.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-secondary" onClick={() => handleEditCustomer(c.id, c.name)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', marginRight: '0.5rem' }}>Edit</button>
                    <button className="btn" onClick={() => handleDeleteCustomer(c.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', background: 'var(--danger, #ff4444)' }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'materials' && user.role === 'admin' ? (
        <div className="glass-panel" style={{ padding: '1rem' }}>
          <table className="glass-table">
            <thead>
              <tr>
                <th>Material ID</th>
                <th>Name</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {materials.map(m => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 500 }}>#{m.id}</td>
                  <td>{m.name}</td>
                  <td>{new Date(m.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-secondary" onClick={() => handleEditMaterial(m.id, m.name)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', marginRight: '0.5rem' }}>Edit</button>
                    <button className="btn" onClick={() => handleDeleteMaterial(m.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', background: 'var(--danger, #ff4444)' }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'process_types' && user.role === 'admin' ? (
        <div className="glass-panel" style={{ padding: '1rem' }}>
          <table className="glass-table">
            <thead>
              <tr>
                <th>Process Type ID</th>
                <th>Name</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {processTypes.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 500 }}>#{p.id}</td>
                  <td>{p.name}</td>
                  <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-secondary" onClick={() => handleEditProcessType(p.id, p.name)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', marginRight: '0.5rem' }}>Edit</button>
                    <button className="btn" onClick={() => handleDeleteProcessType(p.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', background: 'var(--danger, #ff4444)' }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* New Job Modal */}
      {showNewJobModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3>Create New Job</h3>
              <button onClick={() => setShowNewJobModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleCreateJob}>
              <input type="text" placeholder="Job Name/Number (Optional if autonumbering)" value={newJob.name} onChange={e => setNewJob({...newJob, name: e.target.value})} />
              
              <select value={newJob.customer_id} onChange={e => setNewJob({...newJob, customer_id: e.target.value, new_customer_name: ''})} required style={{ width: '100%', marginBottom: '1rem', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                <option value="">-- Select Customer --</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                <option value="new">-- Add New Customer --</option>
              </select>

              {newJob.customer_id === 'new' && (
                <input type="text" placeholder="New Customer Name" required value={newJob.new_customer_name} onChange={e => setNewJob({...newJob, new_customer_name: e.target.value})} style={{ marginBottom: '1rem' }} />
              )}
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Quote Date</label>
                  <input type="date" value={newJob.quote_date} onChange={e => setNewJob({...newJob, quote_date: e.target.value})} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Quote Number</label>
                  <input type="text" placeholder="Quote Number" value={newJob.quote_number} onChange={e => setNewJob({...newJob, quote_number: e.target.value})} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>PO Received Date</label>
                  <input type="date" value={newJob.po_date} onChange={e => setNewJob({...newJob, po_date: e.target.value})} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Job Due Date</label>
                  <input type="date" value={newJob.due_date} onChange={e => setNewJob({...newJob, due_date: e.target.value})} />
                </div>
              </div>

              <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h4 style={{ margin: '0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Material Tracking</h4>
                  <button type="button" className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => setNewJob({...newJob, job_materials: [...(newJob.job_materials || []), { material_id: '', vendor_id: '', quantity: '', units: '', cost: '', order_date: '', due_date: '', received_date: '' }]})}>+ Add Material</button>
                </div>
                
                {(newJob.job_materials || []).length === 0 && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>No materials added.</p>
                )}

                {(newJob.job_materials || []).map((mat, index) => (
                  <div key={index} style={{ padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', marginBottom: '1rem', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <strong style={{ fontSize: '0.8rem' }}>Material #{index + 1}</strong>
                      <button type="button" style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '0.8rem' }} onClick={() => {
                        const updated = [...newJob.job_materials];
                        updated.splice(index, 1);
                        setNewJob({...newJob, job_materials: updated});
                      }}>Remove</button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.5rem' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Material</label>
                        <select value={mat.material_id} onChange={e => { const u = [...newJob.job_materials]; u[index].material_id = e.target.value; setNewJob({...newJob, job_materials: u}) }} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
                          <option value="">-- Select Material --</option>
                          {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Vendor</label>
                        <select value={mat.vendor_id} onChange={e => { const u = [...newJob.job_materials]; u[index].vendor_id = e.target.value; setNewJob({...newJob, job_materials: u}) }} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
                          <option value="">-- Select Vendor --</option>
                          {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '0.5rem' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Quantity</label>
                        <input type="number" step="0.01" value={mat.quantity} onChange={e => { const u = [...newJob.job_materials]; u[index].quantity = e.target.value; setNewJob({...newJob, job_materials: u}) }} style={{ width: '100%' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Units</label>
                        <input type="text" placeholder="e.g. lbs, ft" value={mat.units} onChange={e => { const u = [...newJob.job_materials]; u[index].units = e.target.value; setNewJob({...newJob, job_materials: u}) }} style={{ width: '100%' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Cost</label>
                        <input type="number" step="0.01" value={mat.cost} onChange={e => { const u = [...newJob.job_materials]; u[index].cost = e.target.value; setNewJob({...newJob, job_materials: u}) }} style={{ width: '100%' }} />
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Order Date</label>
                        <input type="date" value={mat.order_date} onChange={e => { const u = [...newJob.job_materials]; u[index].order_date = e.target.value; setNewJob({...newJob, job_materials: u}) }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Due Date</label>
                        <input type="date" value={mat.due_date} onChange={e => { const u = [...newJob.job_materials]; u[index].due_date = e.target.value; setNewJob({...newJob, job_materials: u}) }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Received</label>
                        <input type="date" value={mat.received_date} onChange={e => { const u = [...newJob.job_materials]; u[index].received_date = e.target.value; setNewJob({...newJob, job_materials: u}) }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <select value={newJob.assigned_to} onChange={e => setNewJob({...newJob, assigned_to: e.target.value})}>
                <option value="">-- Assign To (Optional) --</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
              <select value={newJob.status} onChange={e => setNewJob({...newJob, status: e.target.value})} required style={{ marginTop: '1rem', width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                <option value="Quoting">Quoting</option>
                <option value="Pending">Pending</option>
                <option value="In Process">In Process</option>
                <option value="Paused">Paused</option>
                <option value="Partial">Partial</option>
                <option value="Complete">Complete</option>
              </select>
              <textarea placeholder="General Notes..." rows="3" value={newJob.notes} onChange={e => setNewJob({...newJob, notes: e.target.value})} style={{ marginTop: '1rem' }} />
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowNewJobModal(false)}>Cancel</button>
                <button type="submit" className="btn">Create Job</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
