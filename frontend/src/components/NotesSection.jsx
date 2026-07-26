import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../AuthContext';
import { MessageSquare, Send } from 'lucide-react';

const NotesSection = ({ entityType, entityId }) => {
  const { user } = useContext(AuthContext);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchNotes = async () => {
    try {
      const res = await fetch(`/api/notes/${entityType}/${entityId}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setNotes(await res.json());
      }
    } catch (err) {
      console.error("Error fetching notes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (entityId) {
      fetchNotes();
    }
  }, [entityType, entityId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify({
          entity_type: entityType,
          entity_id: entityId,
          content: newNote
        })
      });
      
      if (res.ok) {
        setNewNote('');
        fetchNotes();
      }
    } catch (err) {
      console.error("Error adding note:", err);
    }
  };

  return (
    <div style={{ marginTop: '1.5rem', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
      <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--text-main)' }}>
        <MessageSquare size={16} /> Discussion & Notes
      </h4>
      
      {loading ? (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading notes...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem', maxHeight: '300px', overflowY: 'auto' }}>
          {notes.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>No notes yet. Be the first to add one!</div>
          ) : (
            notes.map(note => (
              <div key={note.id} style={{ background: 'var(--bg-card)', padding: '0.75rem', borderRadius: '6px', border: 'var(--glass-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <strong>{note.username}</strong>
                  <span>{new Date(note.created_at).toLocaleString()}</span>
                </div>
                <div style={{ fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>
                  {note.content}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
        <input 
          type="text" 
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Add a note..." 
          style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.9rem' }}
        />
        <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }} disabled={!newNote.trim()}>
          <Send size={14} /> Send
        </button>
      </form>
    </div>
  );
};

export default NotesSection;
