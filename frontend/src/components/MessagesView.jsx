import React, { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../AuthContext';
import { Send, User } from 'lucide-react';

const MessagesView = () => {
  const { user } = useContext(AuthContext);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchConversation(selectedUser.id);
      
      // Polling for new messages in active conversation
      const interval = setInterval(() => {
        fetchConversation(selectedUser.id, false);
      }, 5000);
      
      return () => clearInterval(interval);
    }
  }, [selectedUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users/list', {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        const allUsers = await res.json();
        // Exclude self
        setUsers(allUsers.filter(u => u.id !== user.id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversation = async (userId, setLoadState = true) => {
    if (setLoadState) setLoading(true);
    try {
      const res = await fetch(`/api/messages/conversation/${userId}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setMessages(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (setLoadState) setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;
    
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.accessToken}`
        },
        body: JSON.stringify({
          receiver_id: selectedUser.id,
          content: newMessage
        })
      });
      
      if (res.ok) {
        setNewMessage('');
        fetchConversation(selectedUser.id, false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="animate-fade-in" style={{ height: 'calc(100vh - 120px)', display: 'flex', gap: '1.5rem' }}>
      
      {/* Sidebar: Users List */}
      <div className="glass-panel" style={{ width: '300px', display: 'flex', flexDirection: 'column', padding: '1rem' }}>
        <h3 style={{ marginBottom: '1rem', borderBottom: 'var(--glass-border)', paddingBottom: '0.5rem' }}>Direct Messages</h3>
        <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {users.map(u => (
            <button 
              key={u.id}
              onClick={() => setSelectedUser(u)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem', 
                padding: '0.75rem', borderRadius: '8px',
                background: selectedUser?.id === u.id ? 'var(--bg-card)' : 'transparent',
                border: selectedUser?.id === u.id ? 'var(--glass-border)' : '1px solid transparent',
                color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left',
                transition: 'all 0.2s ease'
              }}
              className="hover:bg-opacity-50"
            >
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={16} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 'bold', fontSize: '0.95rem' }}>{u.username}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.role}</span>
              </div>
            </button>
          ))}
          {users.length === 0 && !loading && (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1rem' }}>No other users found.</div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
        {selectedUser ? (
          <>
            {/* Chat Header */}
            <div style={{ padding: '1rem 1.5rem', borderBottom: 'var(--glass-border)', background: 'rgba(0,0,0,0.2)' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={20} /> Chatting with {selectedUser.username}
              </h3>
            </div>

            {/* Messages Feed */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {messages.length === 0 ? (
                <div style={{ margin: 'auto', color: 'var(--text-muted)' }}>Say hi to {selectedUser.username}!</div>
              ) : (
                messages.map(msg => {
                  const isMine = msg.sender_id === user.id;
                  return (
                    <div key={msg.id} style={{
                      alignSelf: isMine ? 'flex-end' : 'flex-start',
                      maxWidth: '70%',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem'
                    }}>
                      <div style={{
                        background: isMine ? 'var(--accent)' : 'var(--bg-card)',
                        color: isMine ? 'white' : 'var(--text-main)',
                        padding: '0.75rem 1rem',
                        borderRadius: '12px',
                        borderBottomRightRadius: isMine ? '2px' : '12px',
                        borderBottomLeftRadius: !isMine ? '2px' : '12px',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                      }}>
                        {msg.content}
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', alignSelf: isMine ? 'flex-end' : 'flex-start', margin: '0 0.25rem' }}>
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} style={{ padding: '1rem', borderTop: 'var(--glass-border)', background: 'rgba(0,0,0,0.2)', display: 'flex', gap: '0.75rem' }}>
              <input 
                type="text" 
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: '24px' }}
                autoFocus
              />
              <button type="submit" className="btn btn-primary" style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }} disabled={!newMessage.trim()}>
                <Send size={20} />
              </button>
            </form>
          </>
        ) : (
          <div style={{ margin: 'auto', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <User size={48} opacity={0.5} />
            <p>Select a user from the sidebar to start messaging.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagesView;
