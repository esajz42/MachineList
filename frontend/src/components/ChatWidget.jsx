import React, { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../AuthContext';
import { Send, User, MessageCircle, X, ChevronLeft } from 'lucide-react';

const ChatWidget = () => {
  const { user } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [globalUnreadCount, setGlobalUnreadCount] = useState(0);

  const messagesEndRef = useRef(null);

  // Poll for conversations/unread count
  useEffect(() => {
    if (!user) return;
    
    const fetchConversations = async () => {
      try {
        const res = await fetch('/api/messages/conversations', {
          headers: { 'Authorization': `Bearer ${user.accessToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
          const totalUnread = data.reduce((acc, u) => acc + (u.unread_count || 0), 0);
          setGlobalUnreadCount(totalUnread);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchConversations();
    const interval = setInterval(fetchConversations, 5000);
    return () => clearInterval(interval);
  }, [user]);

  // Poll for active conversation
  useEffect(() => {
    if (selectedUser && isOpen) {
      fetchConversation(selectedUser.id);
      
      const interval = setInterval(() => {
        fetchConversation(selectedUser.id, false);
      }, 3000);
      
      return () => clearInterval(interval);
    }
  }, [selectedUser, isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversation = async (userId, setLoadState = true) => {
    try {
      const res = await fetch(`/api/messages/conversation/${userId}`, {
        headers: { 'Authorization': `Bearer ${user.accessToken}` }
      });
      if (res.ok) {
        setMessages(await res.json());
      }
    } catch (err) {
      console.error(err);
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

  if (!user) return null;

  return (
    <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 9999 }}>
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            width: '60px', height: '60px', borderRadius: '50%',
            background: 'var(--accent)', color: 'white',
            border: 'none', cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative', transition: 'transform 0.2s'
          }}
          className="hover:scale-105"
        >
          <MessageCircle size={28} />
          {globalUnreadCount > 0 && (
            <span style={{
              position: 'absolute', top: '0', right: '0',
              background: 'var(--error)', color: 'white',
              borderRadius: '50%', width: '22px', height: '22px',
              fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 'bold', border: '2px solid var(--bg-color)'
            }}>
              {globalUnreadCount > 99 ? '99+' : globalUnreadCount}
            </span>
          )}
        </button>
      ) : (
        <div className="animate-fade-in" style={{
          width: '350px', height: '500px', display: 'flex', flexDirection: 'column',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)', borderRadius: '12px', overflow: 'hidden',
          background: 'var(--bg-color)'
        }}>
          {/* Header */}
          <div style={{ padding: '1rem', borderBottom: 'var(--glass-border)', background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {selectedUser ? (
                <button onClick={() => setSelectedUser(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}>
                  <ChevronLeft size={20} /> Back
                </button>
              ) : (
                <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MessageCircle size={20} /> Messages
                </h3>
              )}
            </div>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }}>
              <X size={20} />
            </button>
          </div>

          {/* Body */}
          {selectedUser ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {/* Messages Feed */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {messages.length === 0 ? (
                  <div style={{ margin: 'auto', color: 'var(--text-muted)' }}>Say hi to {selectedUser.username}!</div>
                ) : (
                  messages.map(msg => {
                    const isMine = msg.sender_id === user.id;
                    return (
                      <div key={msg.id} style={{
                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                        maxWidth: '80%',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem'
                      }}>
                        <div style={{
                          background: isMine ? 'var(--accent)' : 'var(--bg-card)',
                          color: isMine ? 'white' : 'var(--text-main)',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '12px',
                          borderBottomRightRadius: isMine ? '2px' : '12px',
                          borderBottomLeftRadius: !isMine ? '2px' : '12px',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                          fontSize: '0.9rem',
                          wordBreak: 'break-word'
                        }}>
                          {msg.content}
                        </div>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', alignSelf: isMine ? 'flex-end' : 'flex-start', margin: '0 0.25rem' }}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} style={{ padding: '0.75rem', borderTop: 'var(--glass-border)', background: 'rgba(0,0,0,0.2)', display: 'flex', gap: '0.5rem' }}>
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '24px', fontSize: '0.9rem', color: 'var(--text-main)', background: 'var(--bg-color)', border: '1px solid var(--border-color)' }}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary" style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }} disabled={!newMessage.trim()}>
                  <Send size={16} />
                </button>
              </form>
            </div>
          ) : (
            <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', padding: '0.5rem' }}>
              {users.map(u => (
                <button 
                  key={u.id}
                  onClick={() => setSelectedUser(u)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem', 
                    padding: '0.75rem', borderRadius: '8px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                  className="hover:bg-opacity-50"
                >
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={20} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
                    <span style={{ fontWeight: u.unread_count > 0 ? 'bold' : 'normal', fontSize: '0.95rem', color: u.unread_count > 0 ? 'var(--text-main)' : 'var(--text-muted)' }}>
                      {u.username}
                    </span>
                    {u.last_message_time && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {new Date(u.last_message_time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                  {u.unread_count > 0 && (
                    <div style={{
                      background: 'var(--error)', color: 'white',
                      borderRadius: '12px', padding: '0.1rem 0.5rem',
                      fontSize: '0.75rem', fontWeight: 'bold'
                    }}>
                      {u.unread_count}
                    </div>
                  )}
                </button>
              ))}
              {users.length === 0 && (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 1rem' }}>No other users found.</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatWidget;
