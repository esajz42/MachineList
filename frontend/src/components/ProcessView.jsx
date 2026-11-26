import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { ArrowLeft, Plus, CheckCircle, Clock, AlertTriangle, Trash2 } from 'lucide-react';
import NotesSection from './NotesSection';

const ProcessView = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [part, setPart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usersList, setUsersList] = useState([]);
  const [processTypes, setProcessTypes] = useState([]);
  const [showNewProcessModal, setShowNewProcessModal] = useState(false);
  
  const [newProcess, setNewProcess] = useState({ name: '', process_type_id: '', new_process_type_name: '', instructions: '', order_index: 1, assigned_to: '', due_date: '' });
  const [activeUpdateProcess, setActiveUpdateProcess] = useState(null);
  const [updateData, setUpdateData] = useState({ process_type_id: '', new_process_type_name: '', status: '', time_spent_minutes: 0, remakes: 0, problem_notes: '', assigned_to: '', due_date: '' });

  useEffect(() => {
    fetchPart();
    fetchUsers();
  }, [id]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users/list', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) setUsersList(await res.json());

      const pTypeRes = await fetch('/api/process-types', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (pTypeRes.ok) setProcessTypes(await pTypeRes.json());
    } catch (err) { console.error(err); }
  };

  const fetchPart = async () => {
    try {
      const res = await fetch(`/api/parts/${id}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setPart(await res.json());
      } else {
        navigate('/'); // Go back if part not found
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProcess = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/parts/${id}/processes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(newProcess)
      });
      if (res.ok) {
        setShowNewProcessModal(false);
        setNewProcess({ name: '', process_type_id: '', new_process_type_name: '', instructions: '', order_index: (part.processes?.length || 0) + 2, assigned_to: '', due_date: '' });
        fetchPart();
        const pTypeRes = await fetch('/api/process-types', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (pTypeRes.ok) setProcessTypes(await pTypeRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const renderDueDateBadge = (dateString, status) => {
    if (!dateString) return <span style={{ color: 'var(--text-muted)' }}>No Due Date</span>;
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
      <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start', marginTop: '0.5rem' }}>
        <span style={style}>{text}</span>
      </div>
    );
  };

  const openUpdateModal = (proc) => {
    setActiveUpdateProcess(proc);
    setUpdateData({
      name: proc.name || '',
      process_type_id: proc.process_type_id || '',
      new_process_type_name: '',
      instructions: proc.instructions || '',
      order_index: proc.order_index || 1,
      status: proc.status,
      time_spent_minutes: proc.time_spent_minutes || 0,
      remakes: proc.remakes || 0,
      problem_notes: proc.problem_notes || '',
      assigned_to: proc.assigned_to || '',
      due_date: proc.due_date || ''
    });
  };

  const handleUpdateProcess = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/processes/${activeUpdateProcess.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(updateData)
      });
      if (res.ok) {
        setActiveUpdateProcess(null);
        fetchPart();
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteProcess = async (processId) => {
    if (!window.confirm("Are you sure you want to delete this process?")) return;
    try {
      const res = await fetch(`/api/processes/${processId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) fetchPart();
    } catch (err) { console.error(err); }
  };

  const getStatusBadgeClass = (status) => {
    if (!status) return 'badge badge-pending';
    return `badge badge-${status.toLowerCase().replace(' ', '-')}`;
  };

  if (loading) return <div style={{textAlign: 'center', marginTop: '3rem'}}>Loading part details...</div>;
  if (!part) return <div>Part not found</div>;

  return (
    <div className="animate-fade-in">
      <Link to={`/job/${part.job_id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
        <ArrowLeft size={18} /> Back to Job
      </Link>

      <div className="glass-panel" style={{ marginBottom: '2rem' }}>
        <div className="flex-between">
          <h2>Part: {part.part_number}</h2>
          <span className={getStatusBadgeClass(part.status)}>{part.status}</span>
        </div>
        <div style={{ color: 'var(--text-muted)' }}>
          <p>{part.description}</p>
          <p><strong>Qty:</strong> {part.quantity} | <strong>Material:</strong> {part.material}</p>
        </div>
      </div>

      <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
        <h3>Manufacturing Processes</h3>
        {(user.role === 'manager' || user.role === 'admin') && (
          <button className="btn" onClick={() => setShowNewProcessModal(true)}>
            <Plus size={18} /> Add Process
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {part.processes?.map((proc, index) => (
          <div key={proc.id} className="glass-panel" style={{ borderLeft: proc.status === 'Completed' ? '4px solid var(--completed)' : '4px solid var(--border-color)' }}>
            <div className="flex-between">
              <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ 
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', 
                  width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', fontSize: '0.8rem' 
                }}>{index + 1}</span>
                {proc.name}
                {proc.process_type_name && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>({proc.process_type_name})</span>}
              </h4>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <span className={getStatusBadgeClass(proc.status)}>{proc.status}</span>
                {(user.role === 'manager' || user.role === 'admin') && (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-secondary" onClick={() => openUpdateModal(proc)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>
                      Edit
                    </button>
                    <button className="btn btn-secondary" onClick={() => handleDeleteProcess(proc.id)} style={{ padding: '0.25rem', color: 'var(--error)', border: 'none' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            <div style={{ margin: '1rem 0', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', fontSize: '0.95rem' }}>
              <strong>Instructions:</strong><br/>
              {proc.instructions}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Clock size={14}/> {proc.time_spent_minutes || 0} mins</span>
                {proc.remakes > 0 && <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--warning)' }}><AlertTriangle size={14}/> {proc.remakes} Remakes</span>}
                <span><strong>Assigned:</strong> {proc.assigned_to_username ? <span className="badge" style={{background: 'rgba(255,255,255,0.1)'}}>{proc.assigned_to_username}</span> : 'Unassigned'}</span>
                <span>{renderDueDateBadge(proc.due_date, proc.status)}</span>
              </div>
              
              <button className="btn btn-secondary" onClick={() => openUpdateModal(proc)}>
                {(user.role === 'manager' || user.role === 'admin') ? 'Edit / Update Process' : 'Update Status / Log Time'}
              </button>
            </div>
            
            {proc.problem_notes && (
              <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', color: 'var(--danger)', fontSize: '0.875rem' }}>
                <strong>Problem Note:</strong> {proc.problem_notes}
              </div>
            )}
            
            <NotesSection entityType="process" entityId={proc.id} />
          </div>
        ))}
        {part.processes?.length === 0 && (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No processes defined for this part.</p>
        )}
      </div>

      {/* Update Process Modal */}
      {activeUpdateProcess && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <h3>Update Process: {activeUpdateProcess.name}</h3>
            <form onSubmit={handleUpdateProcess}>
              {(user.role === 'manager' || user.role === 'admin') && (
                <>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Process Name (Optional if autonumbering)</label>
                    <input type="text" value={updateData.name} onChange={e => setUpdateData({...updateData, name: e.target.value})} />
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Process Type</label>
                    <select value={updateData.process_type_id} onChange={e => setUpdateData({...updateData, process_type_id: e.target.value, new_process_type_name: ''})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                      <option value="">-- Select Process Type --</option>
                      {processTypes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      <option value="new">-- Add New Process Type --</option>
                    </select>
                    {updateData.process_type_id === 'new' && (
                      <input type="text" placeholder="New Process Type Name" required value={updateData.new_process_type_name} onChange={e => setUpdateData({...updateData, new_process_type_name: e.target.value})} style={{ marginTop: '0.5rem' }} />
                    )}
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Instructions</label>
                    <textarea rows="3" value={updateData.instructions} onChange={e => setUpdateData({...updateData, instructions: e.target.value})} required></textarea>
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Order Index</label>
                    <input type="number" min="1" value={updateData.order_index} onChange={e => setUpdateData({...updateData, order_index: parseInt(e.target.value) || 1})} required />
                  </div>
                </>
              )}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Status</label>
                <select value={updateData.status} onChange={e => setUpdateData({...updateData, status: e.target.value})}>
                  <option value="Pending">Pending</option>
                  <option value="In Process">In Process</option>
                  <option value="Paused">Paused</option>
                  <option value="Partial">Partial</option>
                  <option value="Complete">Complete</option>
                </select>
              </div>
              
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Total Time Spent (Minutes)</label>
                <input type="number" min="0" value={updateData.time_spent_minutes} onChange={e => setUpdateData({...updateData, time_spent_minutes: parseInt(e.target.value) || 0})} />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Remakes (Count)</label>
                <input type="number" min="0" value={updateData.remakes} onChange={e => setUpdateData({...updateData, remakes: parseInt(e.target.value) || 0})} />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--warning)' }}>Problem Notes (if any)</label>
                <textarea rows="3" value={updateData.problem_notes} onChange={e => setUpdateData({...updateData, problem_notes: e.target.value})}></textarea>
              </div>

              {(user.role === 'manager' || user.role === 'admin') && (
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Due Date</label>
                    <input type="date" value={updateData.due_date} onChange={e => setUpdateData({...updateData, due_date: e.target.value})} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Assigned To</label>
                    <select value={updateData.assigned_to} onChange={e => setUpdateData({...updateData, assigned_to: e.target.value})}>
                      <option value="">-- Unassigned --</option>
                      {usersList.map(u => (
                        <option key={u.id} value={u.id}>{u.username}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setActiveUpdateProcess(null)}>Cancel</button>
                <button type="submit" className="btn">Save Updates</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Process Modal */}
      {showNewProcessModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3>Add Process Step</h3>
              <button onClick={() => setShowNewProcessModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleCreateProcess}>
              <input type="text" placeholder="Process Name (Optional if autonumbering)" value={newProcess.name} onChange={e => setNewProcess({...newProcess, name: e.target.value})} />
              
              <div style={{ marginBottom: '1rem' }}>
                <select value={newProcess.process_type_id} onChange={e => setNewProcess({...newProcess, process_type_id: e.target.value, new_process_type_name: ''})} required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                  <option value="">-- Select Process Type --</option>
                  {processTypes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  <option value="new">-- Add New Process Type --</option>
                </select>
                {newProcess.process_type_id === 'new' && (
                  <input type="text" placeholder="New Process Type Name" required value={newProcess.new_process_type_name} onChange={e => setNewProcess({...newProcess, new_process_type_name: e.target.value})} style={{ marginTop: '0.5rem' }} />
                )}
              </div>

              <textarea placeholder="Instructions for Machinist..." required rows="4" value={newProcess.instructions} onChange={e => setNewProcess({...newProcess, instructions: e.target.value})}></textarea>
              <input type="number" placeholder="Order / Step Number" required min="1" value={newProcess.order_index} onChange={e => setNewProcess({...newProcess, order_index: parseInt(e.target.value) || 1})} />
              <input type="date" placeholder="Due Date" value={newProcess.due_date} onChange={e => setNewProcess({...newProcess, due_date: e.target.value})} />
              <select value={newProcess.assigned_to} onChange={e => setNewProcess({...newProcess, assigned_to: e.target.value})}>
                <option value="">-- Assign To (Optional) --</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
              
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowNewProcessModal(false)}>Cancel</button>
                <button type="submit" className="btn">Add Process</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProcessView;
