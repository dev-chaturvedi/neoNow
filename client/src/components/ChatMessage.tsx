import type { ChatMessage } from '../types/chat';

interface ChatMessageProps {
  message: ChatMessage;
  isOwn: boolean;
}

export function ChatMessage({ message, isOwn }: ChatMessageProps) {
  const timestamp = new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      className={`message-item ${isOwn ? 'self' : 'peer'}`}
      data-testid="txt__messageItem"
      aria-label={isOwn ? 'Sent message' : 'Received message'}
    >
      <div className="message-bubble">
        <div className="message-text">{message.text}</div>
        <time className="message-time" dateTime={message.createdAt}>
          {timestamp}
        </time>
      </div>
    </div>
  );
}
