import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { ArrowLeft, Plus, FileText, Upload, Trash2, MessageSquare } from 'lucide-react';
import NotesSection from './NotesSection';

const JobDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usersList, setUsersList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [processTypes, setProcessTypes] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [showNewPartModal, setShowNewPartModal] = useState(false);
  const [newPart, setNewPart] = useState({ part_number: '', description: '', quantity: 1, material_id: '', new_material_name: '', assigned_to: '', due_date: '' });

  const [showEditJobModal, setShowEditJobModal] = useState(false);
  const [editJobData, setEditJobData] = useState({ name: '', customer_id: '', new_customer_name: '', due_date: '', assigned_to: '', notes: '', status: '', quote_date: '', quote_number: '', po_date: '', job_materials: [] });

  const [activeEditPart, setActiveEditPart] = useState(null);
  const [editPartData, setEditPartData] = useState({ part_number: '', description: '', quantity: 1, material_id: '', new_material_name: '', assigned_to: '', due_date: '' });

  // Files
  const [files, setFiles] = useState([]);

  useEffect(() => {
    fetchJob();
    fetchFiles();
    fetchUsers();
  }, [id]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users/list', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) setUsersList(await res.json());

      const custRes = await fetch('/api/customers', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (custRes.ok) setCustomers(await custRes.json());

      const matRes = await fetch('/api/materials', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (matRes.ok) setMaterials(await matRes.json());

      const pTypeRes = await fetch('/api/process-types', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (pTypeRes.ok) setProcessTypes(await pTypeRes.json());

      const vRes = await fetch('/api/vendors', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (vRes.ok) setVendors(await vRes.json());
    } catch (err) { console.error(err); }
  };

  const fetchJob = async () => {
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setJob(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFiles = async () => {
    try {
      const res = await fetch(`/api/files/job/${id}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) setFiles(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleCreatePart = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/jobs/${id}/parts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(newPart)
      });
      if (res.ok) {
        setShowNewPartModal(false);
        setNewPart({ part_number: '', description: '', quantity: 1, material_id: '', new_material_name: '', assigned_to: '', due_date: '' });
        fetchJob();
        // Refresh materials in case a new one was added
        const matRes = await fetch('/api/materials', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (matRes.ok) setMaterials(await matRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const openEditJobModal = () => {
    setEditJobData({
      name: job.name,
      customer_id: job.customer_id || '',
      new_customer_name: '',
      due_date: job.due_date || '',
      assigned_to: job.assigned_to || '',
      notes: job.notes || '',
      status: job.status || 'Pending',
      quote_date: job.quote_date || '',
      quote_number: job.quote_number || '',
      po_date: job.po_date || '',
      job_materials: job.job_materials ? JSON.parse(JSON.stringify(job.job_materials)) : []
    });
    setShowEditJobModal(true);
  };

  const handleUpdateJob = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(editJobData)
      });
      if (res.ok) {
        setShowEditJobModal(false);
        fetchJob();
        // Refresh customers, materials, vendors in case new ones were added
        const custRes = await fetch('/api/customers', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (custRes.ok) setCustomers(await custRes.json());
        
        const matRes = await fetch('/api/materials', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (matRes.ok) setMaterials(await matRes.json());

        const vRes = await fetch('/api/vendors', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (vRes.ok) setVendors(await vRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleDownload = async (file) => {
    try {
      const filename = file.file_path.split('/').pop();
      const res = await fetch(`/api/downloads/${filename}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.file_name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        alert("Unauthorized or file not found.");
      }
    } catch (e) {
      console.error(e);
      alert("Error downloading file.");
    }
  };

  const handleView = async (file) => {
    try {
      const filename = file.file_path.split('/').pop();
      const res = await fetch(`/api/downloads/${filename}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      } else {
        alert("Unauthorized or file not found.");
      }
    } catch (e) {
      console.error(e);
      alert("Error viewing file.");
    }
  };

  const openEditPartModal = (part) => {
    setActiveEditPart(part.id);
    setEditPartData({
      part_number: part.part_number,
      description: part.description,
      quantity: part.quantity,
      material_id: part.material_id || '',
      new_material_name: '',
      assigned_to: part.assigned_to || '',
      due_date: part.due_date || '',
      status: part.status || 'Pending'
    });
  };

  const handleUpdatePart = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/parts/${activeEditPart}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify(editPartData)
      });
      if (res.ok) {
        setActiveEditPart(null);
        fetchJob();
        const matRes = await fetch('/api/materials', { headers: { 'Authorization': `Bearer ${user.accessToken}` } });
        if (matRes.ok) setMaterials(await matRes.json());
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteJob = async () => {
    if (!window.confirm("Are you sure you want to delete this job?")) return;
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) navigate('/');
    } catch (err) { console.error(err); }
  };

  const handleDeletePart = async (e, partId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this part?")) return;
    try {
      const res = await fetch(`/api/parts/${partId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) fetchJob();
    } catch (err) { console.error(err); }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('entity_type', 'job');
    formData.append('entity_id', id);

    try {
      const res = await fetch(`/api/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${user.accessToken}` },
        body: formData
      });
      if (res.ok) fetchFiles();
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

  if (loading) return <div style={{textAlign: 'center', marginTop: '3rem'}}>Loading job details...</div>;
  if (!job) return <div>Job not found</div>;

  return (
    <div className="animate-fade-in">
      <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
        <ArrowLeft size={18} /> Back to Dashboard
      </Link>

      <div className="glass-panel" style={{ marginBottom: '2rem' }}>
        <div className="flex-between">
          <h2>{job.name}</h2>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span className={`badge badge-${job.status.toLowerCase().replace(' ', '-')}`}>{job.status}</span>
            {(user.role === 'manager' || user.role === 'admin') && (
              <>
                <button className="btn btn-secondary" onClick={openEditJobModal} style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}>
                  Edit Job
                </button>
                <button className="btn btn-secondary" onClick={handleDeleteJob} style={{ color: 'var(--error)', borderColor: 'transparent', padding: '0.25rem 0.5rem' }} title="Delete Job">
                  <Trash2 size={18} />
                </button>
              </>
            )}
          </div>
        </div>
        <div style={{ color: 'var(--text-muted)', marginBottom: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <p><strong>Customer:</strong> {job.customer_id ? `Customer #${job.customer_id}` : 'No Customer'}</p>
            <p><strong>Due Date:</strong> {job.due_date}</p>
            {job.quote_date && <p><strong>Quote Date:</strong> {job.quote_date}</p>}
            {job.quote_number && <p><strong>Quote Number:</strong> {job.quote_number}</p>}
            {job.po_date && <p><strong>PO Received:</strong> {job.po_date}</p>}
            {job.notes && <p><strong>Notes:</strong> {job.notes}</p>}
          </div>
          <div style={{ background: 'rgba(0,0,0,0.1)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-main)', fontSize: '0.9rem' }}>Material Tracking</h4>
            {(!job.job_materials || job.job_materials.length === 0) ? (
              <p style={{ fontStyle: 'italic', fontSize: '0.8rem', margin: 0 }}>No materials added.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {job.job_materials.map((mat, idx) => (
                  <div key={idx} style={{ background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '4px', fontSize: '0.8rem', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <strong>{mat.material_name || 'Unknown Material'}</strong>
                      <span style={{ color: 'var(--text-muted)' }}>{mat.vendor_name || 'No Vendor'}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span>Qty: {mat.quantity || '-'} {mat.units || ''}</span>
                      <span>Cost: {mat.cost ? `$${mat.cost}` : '-'}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', color: 'var(--text-muted)' }}>
                      <span>Ordered: {mat.order_date || '-'}</span>
                      <span>Due: {mat.due_date || '-'}</span>
                      <span style={{ color: mat.received_date ? 'var(--success)' : 'inherit' }}>Rcvd: {mat.received_date || '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: 'var(--glass-border)' }}>
          <h3>Artifacts / Files</h3>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {files.map(f => (
              <span key={f.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-card)', padding: '0.5rem 1rem', borderRadius: '8px', border: 'var(--glass-border)' }}>
                <FileText size={16} /> {f.file_name}
                {user.role === 'admin' && (
                  <>
                    <button onClick={() => handleView(f)} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', marginLeft: '0.5rem', fontSize: '0.8rem' }}>
                      View
                    </button>
                    <button onClick={() => handleDownload(f)} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', marginLeft: '0.5rem', fontSize: '0.8rem' }}>
                      Download
                    </button>
                  </>
                )}
              </span>
            ))}
          </div>
          <div>
            <input type="file" id="file-upload" style={{ display: 'none' }} onChange={handleFileUpload} />
            <label htmlFor="file-upload" className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex' }}>
              <Upload size={16} /> Upload File
            </label>
          </div>
        </div>
        <NotesSection entityType="job" entityId={job.id} />
      </div>

      <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
        <h3>Parts ({job.parts?.length || 0})</h3>
        {(user.role === 'manager' || user.role === 'admin') && (
          <button className="btn" onClick={() => setShowNewPartModal(true)}>
            <Plus size={18} /> Add Part
          </button>
        )}
      </div>

      <div className="grid-3">
        {job.parts?.map(part => (
          <div key={part.id} className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
              <h4 style={{ margin: 0 }}>{part.part_number}</h4>
              {(user.role === 'manager' || user.role === 'admin') && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-secondary" onClick={() => openEditPartModal(part)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>
                    Edit
                  </button>
                  <button className="btn btn-secondary" onClick={(e) => handleDeletePart(e, part.id)} style={{ padding: '0.25rem', color: 'var(--error)', border: 'none' }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>{part.description}</p>
            
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
              <div><strong>Qty:</strong> {part.quantity}</div>
              <div><strong>Material:</strong> {part.material_name || 'None'}</div>
            </div>
            <div style={{ fontSize: '0.9rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
              <strong>Assigned:</strong> {part.assigned_to_username ? <span className="badge" style={{background: 'rgba(255,255,255,0.1)'}}>{part.assigned_to_username}</span> : 'Unassigned'}
              <br/>
              {renderDueDateBadge(part.due_date, part.status)}
            </div>

            <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: 'var(--glass-border)' }}>
              <span className={`badge badge-${(part.status || 'Pending').toLowerCase().replace(' ', '-')}`}>{part.status}</span>
              <Link to={`/process/${part.id}`} style={{ color: 'var(--accent)', fontSize: '0.875rem', fontWeight: 500, float: 'right', textDecoration: 'none' }}>
                Processes &rarr;
              </Link>
            </div>
            {/* Modal-style button for Part Notes to avoid clutter, or just a small collapsible section. Let's do a simple inline NotesSection here since it's constrained in height. */}
            <NotesSection entityType="part" entityId={part.id} />
          </div>
        ))}
      </div>

      {/* New Part Modal */}
      {showNewPartModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3>Add New Part</h3>
              <button onClick={() => setShowNewPartModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleCreatePart}>
              <input type="text" placeholder="Part Number" required value={newPart.part_number} onChange={e => setNewPart({...newPart, part_number: e.target.value})} />
              <input type="text" placeholder="Description" required value={newPart.description} onChange={e => setNewPart({...newPart, description: e.target.value})} />
              <div style={{ display: 'flex', gap: '1rem' }}>
                <input type="number" placeholder="Qty" required min="1" value={newPart.quantity} onChange={e => setNewPart({...newPart, quantity: e.target.value})} style={{ flex: 1 }} />
                <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <select value={newPart.material_id} onChange={e => setNewPart({...newPart, material_id: e.target.value, new_material_name: ''})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                    <option value="">-- Select Material --</option>
                    {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    <option value="new">-- Add New Material --</option>
                  </select>
                  {newPart.material_id === 'new' && (
                    <input type="text" placeholder="New Material Name" required value={newPart.new_material_name} onChange={e => setNewPart({...newPart, new_material_name: e.target.value})} />
                  )}
                </div>
              </div>
              <input type="date" placeholder="Due Date" value={newPart.due_date} onChange={e => setNewPart({...newPart, due_date: e.target.value})} />
              <select value={newPart.assigned_to} onChange={e => setNewPart({...newPart, assigned_to: e.target.value})}>
                <option value="">-- Assign To (Optional) --</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowNewPartModal(false)}>Cancel</button>
                <button type="submit" className="btn">Add Part</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Job Modal */}
      {showEditJobModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3>Edit Job</h3>
              <button onClick={() => setShowEditJobModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleUpdateJob}>
              <input type="text" placeholder="Job Name (Optional if autonumbering)" value={editJobData.name} onChange={e => setEditJobData({...editJobData, name: e.target.value})} />
              
              <select value={editJobData.customer_id} onChange={e => setEditJobData({...editJobData, customer_id: e.target.value, new_customer_name: ''})} required style={{ width: '100%', marginBottom: '1rem', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                <option value="">-- Select Customer --</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                <option value="new">-- Add New Customer --</option>
              </select>

              {editJobData.customer_id === 'new' && (
                <input type="text" placeholder="New Customer Name" required value={editJobData.new_customer_name} onChange={e => setEditJobData({...editJobData, new_customer_name: e.target.value})} style={{ marginBottom: '1rem' }} />
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Quote Date</label>
                  <input type="date" value={editJobData.quote_date} onChange={e => setEditJobData({...editJobData, quote_date: e.target.value})} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Quote Number</label>
                  <input type="text" placeholder="Quote Number" value={editJobData.quote_number} onChange={e => setEditJobData({...editJobData, quote_number: e.target.value})} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>PO Received Date</label>
                  <input type="date" value={editJobData.po_date} onChange={e => setEditJobData({...editJobData, po_date: e.target.value})} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Job Due Date</label>
                  <input type="date" value={editJobData.due_date} onChange={e => setEditJobData({...editJobData, due_date: e.target.value})} />
                </div>
              </div>

              <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h4 style={{ margin: '0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Material Tracking</h4>
                  <button type="button" className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => setEditJobData({...editJobData, job_materials: [...(editJobData.job_materials || []), { material_id: '', vendor_id: '', quantity: '', units: '', cost: '', order_date: '', due_date: '', received_date: '' }]})}>+ Add Material</button>
                </div>
                
                {(editJobData.job_materials || []).length === 0 && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>No materials added.</p>
                )}

                {(editJobData.job_materials || []).map((mat, index) => (
                  <div key={index} style={{ padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', marginBottom: '1rem', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <strong style={{ fontSize: '0.8rem' }}>Material #{index + 1}</strong>
                      <button type="button" style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '0.8rem' }} onClick={() => {
                        const updated = [...editJobData.job_materials];
                        updated.splice(index, 1);
                        setEditJobData({...editJobData, job_materials: updated});
                      }}>Remove</button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.5rem' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Material</label>
                        <select value={mat.material_id} onChange={e => { const u = [...editJobData.job_materials]; u[index].material_id = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
                          <option value="">-- Select Material --</option>
                          {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Vendor</label>
                        <select value={mat.vendor_id} onChange={e => { const u = [...editJobData.job_materials]; u[index].vendor_id = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
                          <option value="">-- Select Vendor --</option>
                          {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '0.5rem' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Quantity</label>
                        <input type="number" step="0.01" value={mat.quantity || ''} onChange={e => { const u = [...editJobData.job_materials]; u[index].quantity = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} style={{ width: '100%' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Units</label>
                        <input type="text" placeholder="e.g. lbs, ft" value={mat.units || ''} onChange={e => { const u = [...editJobData.job_materials]; u[index].units = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} style={{ width: '100%' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Cost</label>
                        <input type="number" step="0.01" value={mat.cost || ''} onChange={e => { const u = [...editJobData.job_materials]; u[index].cost = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} style={{ width: '100%' }} />
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Order Date</label>
                        <input type="date" value={mat.order_date || ''} onChange={e => { const u = [...editJobData.job_materials]; u[index].order_date = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Due Date</label>
                        <input type="date" value={mat.due_date || ''} onChange={e => { const u = [...editJobData.job_materials]; u[index].due_date = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem', display: 'block' }}>Received</label>
                        <input type="date" value={mat.received_date || ''} onChange={e => { const u = [...editJobData.job_materials]; u[index].received_date = e.target.value; setEditJobData({...editJobData, job_materials: u}) }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <select value={editJobData.assigned_to} onChange={e => setEditJobData({...editJobData, assigned_to: e.target.value})}>
                <option value="">-- Assign To (Optional) --</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
              <select value={editJobData.status} onChange={e => setEditJobData({...editJobData, status: e.target.value})} required style={{ marginTop: '1rem', width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                <option value="Pending">Pending</option>
                <option value="Quoting">Quoting</option>
                <option value="In Process">In Process</option>
                <option value="Paused">Paused</option>
                <option value="Partial">Partial</option>
                <option value="Complete">Complete</option>
              </select>
              <textarea placeholder="Additional Notes..." rows="3" value={editJobData.notes} onChange={e => setEditJobData({...editJobData, notes: e.target.value})} style={{ marginTop: '1rem' }}></textarea>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditJobModal(false)}>Cancel</button>
                <button type="submit" className="btn">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Part Modal */}
      {activeEditPart && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3>Edit Part</h3>
              <button onClick={() => setActiveEditPart(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>&times;</button>
            </div>
            <form onSubmit={handleUpdatePart}>
              <input type="text" placeholder="Part Number" required value={editPartData.part_number} onChange={e => setEditPartData({...editPartData, part_number: e.target.value})} />
              <input type="text" placeholder="Description" required value={editPartData.description} onChange={e => setEditPartData({...editPartData, description: e.target.value})} />
              <div style={{ display: 'flex', gap: '1rem' }}>
                <input type="number" placeholder="Qty" required min="1" value={editPartData.quantity} onChange={e => setEditPartData({...editPartData, quantity: e.target.value})} style={{ flex: 1 }} />
                <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <select value={editPartData.material_id} onChange={e => setEditPartData({...editPartData, material_id: e.target.value, new_material_name: ''})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                    <option value="">-- Select Material --</option>
                    {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    <option value="new">-- Add New Material --</option>
                  </select>
                  {editPartData.material_id === 'new' && (
                    <input type="text" placeholder="New Material Name" required value={editPartData.new_material_name} onChange={e => setEditPartData({...editPartData, new_material_name: e.target.value})} />
                  )}
                </div>
              </div>
              <input type="date" placeholder="Due Date" value={editPartData.due_date} onChange={e => setEditPartData({...editPartData, due_date: e.target.value})} />
              <select value={editPartData.assigned_to} onChange={e => setEditPartData({...editPartData, assigned_to: e.target.value})}>
                <option value="">-- Assign To (Optional) --</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
              <select value={editPartData.status} onChange={e => setEditPartData({...editPartData, status: e.target.value})} style={{ marginTop: '1rem', width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-main)' }}>
                <option value="Pending">Pending</option>
                <option value="In Process">In Process</option>
                <option value="Paused">Paused</option>
                <option value="Partial">Partial</option>
                <option value="Complete">Complete</option>
              </select>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setActiveEditPart(null)}>Cancel</button>
                <button type="submit" className="btn">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDetail;
