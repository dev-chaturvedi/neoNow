import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChatMessage } from '../components/ChatMessage';
import { socketService } from '../services/socketService';

export function ChatPage() {
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState(() => socketService.currentSession().messages);
  const [peerId, setPeerId] = useState(() => socketService.currentSession().peerId);
  const [userId, setUserId] = useState(() => socketService.getUserId());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const session = socketService.currentSession();
    if (!session.sessionId) {
      navigate('/');
      return;
    }

    setPeerId(session.peerId);
    setMessages(session.messages);
    setUserId(socketService.getUserId());

    const handleNewMessage = (payload: { id: string; senderId: string; text: string; createdAt: string }) => {
      setMessages((current) => [...current, payload]);
    };

    const handleChatEnded = () => {
      navigate('/');
    };

    socketService.subscribe('chat-message', handleNewMessage);
    socketService.subscribe('chat-ended', handleChatEnded);

    return () => {
      socketService.unsubscribe('chat-message', handleNewMessage);
      socketService.unsubscribe('chat-ended', handleChatEnded);
    };
  }, [navigate]);

  useEffect(() => {
    if (messagesEndRef.current && 'scrollIntoView' in messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const sendMessage = () => {
    const trimmedMessage = messageText.trim();
    if (!trimmedMessage) return;
    socketService.sendMessage(trimmedMessage);
    setMessageText('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const leaveChat = () => {
    socketService.leaveChat();
    navigate('/');
  };

  const isSendDisabled = !messageText.trim();

  return (
    <main className="app-shell">
      <section className="card chat-card">
        <div className="chat-header">
          <div>
            <p className="eyebrow">Live chat</p>
            <h1 data-testid="txt__chatTitle">Chat with {peerId}</h1>
            <div className="chat-meta">
              <span className="status-pill status-pill--active" data-testid="txt__chatStatus">
                In chat
              </span>
              <span className="chat-peer" data-testid="txt__sessionInfo">
                Connected as you
              </span>
            </div>
          </div>
          <button className="secondary-button" onClick={leaveChat} data-testid="txt__leaveChatButton">
            End Chat
          </button>
        </div>

        <div className="message-list" data-testid="txt__messageList">
          {messages.length === 0 ? (
            <div className="empty-state" data-testid="txt__emptyMessageState">
              No messages yet. Start the conversation.
            </div>
          ) : (
            messages.map((message) => (
              <ChatMessage key={message.id} message={message} isOwn={message.senderId === userId} />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-group">
          <textarea
            value={messageText}
            onChange={(event) => setMessageText(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write your message..."
            rows={3}
            data-testid="txt__messageInput"
          />
          <button className="primary-button" onClick={sendMessage} disabled={isSendDisabled} data-testid="txt__sendMessageButton">
            Send Message
          </button>
        </div>
      </section>
    </main>
  );
}
