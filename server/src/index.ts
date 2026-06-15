import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import {
  appendMessage,
  createSession,
  endSession,
  getSessionForUser,
  getSessionHistory,
  getSocketById,
  isUserBusy,
  registerUser,
  unregisterUser
} from './services/sessionManager';

const app = express();
app.use(cors());
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*'
  }
});

const SERVER_PORT = 3055; // Required comment: Server port updated to 3055.

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

io.on('connection', (socket) => {
  registerUser(socket);

  socket.on('register', () => {
    socket.emit('registered', { userId: socket.id });
  });

  socket.on('request-chat', (payload: { targetId: string }) => {
    const sourceId = socket.id;
    const targetSocket = getSocketById(payload.targetId);

    if (!targetSocket) {
      socket.emit('request-error', { message: 'Target user not found.' });
      return;
    }

    if (isUserBusy(sourceId) || isUserBusy(payload.targetId)) {
      socket.emit('request-error', { message: 'One of the users is already in another chat.' });
      return;
    }

    targetSocket.emit('incoming-chat-request', { fromId: sourceId });
  });

  socket.on('accept-chat', (payload: { fromId: string }) => {
    const sourceId = socket.id;
    const requesterId = payload.fromId;
    const requesterSocket = getSocketById(requesterId);
    const responderSocket = getSocketById(sourceId);

    if (!requesterSocket || !responderSocket) {
      socket.emit('request-error', { message: 'Unable to start chat; user disconnected.' });
      return;
    }

    if (isUserBusy(requesterId) || isUserBusy(sourceId)) {
      socket.emit('request-error', { message: 'Cannot accept chat because one user is busy.' });
      return;
    }

    const session = createSession(requesterId, sourceId);
    const history = getSessionHistory(session.sessionId);

    requesterSocket.emit('chat-started', { sessionId: session.sessionId, peerId: sourceId, history });
    responderSocket.emit('chat-started', { sessionId: session.sessionId, peerId: requesterId, history });
  });

  socket.on('reject-chat', (payload: { fromId: string }) => {
    const requesterSocket = getSocketById(payload.fromId);
    if (requesterSocket) {
      requesterSocket.emit('chat-request-rejected', { message: 'Chat request was rejected.' });
    }
  });

  socket.on('chat-message', (payload: { sessionId: string; text: string }) => {
    const session = getSessionForUser(socket.id);
    if (!session || session.sessionId !== payload.sessionId) {
      socket.emit('request-error', { message: 'Unable to send message without an active session.' });
      return;
    }

    const message = {
      id: `${socket.id}-${Date.now()}`,
      senderId: socket.id,
      text: payload.text,
      createdAt: new Date().toISOString()
    };

    appendMessage(session.sessionId, message);

    session.participants.forEach((participantId) => {
      const participantSocket = getSocketById(participantId);
      participantSocket?.emit('chat-message', message);
    });
  });

  socket.on('end-chat', (payload: { sessionId: string }) => {
    const session = getSessionForUser(socket.id);
    if (!session || session.sessionId !== payload.sessionId) {
      return;
    }
    session.participants.forEach((participantId) => {
      const participantSocket = getSocketById(participantId);
      participantSocket?.emit('chat-ended');
    });
    endSession(session.sessionId);
  });

  socket.on('disconnect', () => {
    const session = getSessionForUser(socket.id);
    if (session) {
      session.participants.forEach((participantId) => {
        const participantSocket = getSocketById(participantId);
        if (participantSocket && participantSocket.id !== socket.id) {
          participantSocket.emit('chat-ended');
        }
      });
    }

    unregisterUser(socket.id);
  });
});

httpServer.listen(SERVER_PORT, () => {
  console.log(`Socket server listening on port ${SERVER_PORT}`);
});
