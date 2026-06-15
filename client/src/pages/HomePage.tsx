import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socketService } from '../services/socketService';

export function HomePage() {
  const [targetId, setTargetId] = useState('');
  const [userId, setUserId] = useState('');
  const [requestFrom, setRequestFrom] = useState<string | null>(null);
  const [pendingRequestTo, setPendingRequestTo] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('Connecting to server...');
  const navigate = useNavigate();

  useEffect(() => {
    socketService.connect();

    const handleRegistered = (payload: { userId: string }) => {
      setUserId(payload.userId);
      setStatusMessage('Connected');
    };

    const handleIncomingRequest = (payload: { fromId: string }) => {
      setRequestFrom(payload.fromId);
      setStatusMessage('Incoming chat request');
      setPendingRequestTo(null);
    };

    const handleChatStarted = () => {
      navigate('/chat');
    };

    const handleError = (payload: { message: string }) => {
      setStatusMessage(payload.message);
      setPendingRequestTo(null);
    };

    const handleRejected = (payload: { message: string }) => {
      setStatusMessage(payload.message);
      setPendingRequestTo(null);
    };

    socketService.subscribe('registered', handleRegistered);
    socketService.subscribe('incoming-chat-request', handleIncomingRequest);
    socketService.subscribe('chat-started', handleChatStarted);
    socketService.subscribe('request-error', handleError);
    socketService.subscribe('chat-request-rejected', handleRejected);

    return () => {
      socketService.unsubscribe('registered', handleRegistered);
      socketService.unsubscribe('incoming-chat-request', handleIncomingRequest);
      socketService.unsubscribe('chat-started', handleChatStarted);
      socketService.unsubscribe('request-error', handleError);
      socketService.unsubscribe('chat-request-rejected', handleRejected);
    };
  }, [navigate]);

  const sendRequest = () => {
    const trimmedId = targetId.trim();
    if (!trimmedId) {
      setStatusMessage('Enter a valid connection ID.');
      return;
    }

    setPendingRequestTo(trimmedId);
    setStatusMessage('Chat request sent');
    socketService.sendChatRequest(trimmedId);
  };

  const acceptRequest = () => {
    if (!requestFrom) return;
    socketService.acceptChatRequest(requestFrom);
    setRequestFrom(null);
    setStatusMessage('Chat request accepted');
  };

  const rejectRequest = () => {
    if (!requestFrom) return;
    socketService.rejectChatRequest(requestFrom);
    setRequestFrom(null);
    setStatusMessage('Chat request rejected');
  };

  const isSendDisabled = !targetId.trim() || Boolean(pendingRequestTo) || Boolean(requestFrom);

  return (
    <main className="app-shell">
      <section className="card home-card">
        <div className="home-header">
          <div>
            <p className="eyebrow" data-testid="txt__homeTitle">
              NeonNow Chat
            </p>
            <h1>Connect and chat in real time.</h1>
            <p className="home-copy">Use your connection ID to invite one person at a time. Accept or reject requests quickly and keep the experience focused.</p>
          </div>

          <div className="status-panel">
            <div className={`status-pill ${userId ? 'status-pill--active' : 'status-pill--muted'}`} data-testid="txt__connectionStatus">
              {userId ? 'Connected' : 'Connecting...'}
            </div>
            <div className="status-meta" data-testid="txt__connectionId">
              <span className="status-label">Your ID</span>
              <strong>{userId || '---'}</strong>
            </div>
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="targetId" className="field-label">
            Send a chat request
          </label>
          <input
            id="targetId"
            value={targetId}
            onChange={(event) => setTargetId(event.target.value)}
            placeholder="Enter peer connection ID"
            aria-label="Target connection ID"
            data-testid="txt__targetInput"
          />
          <button
            className="primary-button"
            onClick={sendRequest}
            disabled={Boolean(pendingRequestTo) || Boolean(requestFrom)}
            data-testid="txt__sendRequestButton"
          >
            {pendingRequestTo ? 'Request pending' : 'Send request'}
          </button>
        </div>

        <div className="status-message" aria-live="polite" data-testid="txt__statusMessage">
          {statusMessage}
        </div>

        {requestFrom && (
          <div className="request-card" data-testid="txt__incomingRequest">
            <div className="request-title">Incoming request</div>
            <p className="request-text">Incoming request from {requestFrom}</p>
            <div className="request-actions">
              <button className="primary-button" onClick={acceptRequest} data-testid="txt__acceptButton">
                Accept
              </button>
              <button className="secondary-button" onClick={rejectRequest} data-testid="txt__rejectButton">
                Reject
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
