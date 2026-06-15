import type { ChatMessage, ChatSession } from '../types';
import type { Socket } from 'socket.io';

const activeUsers = new Map<string, Socket>();
const sessions = new Map<string, ChatSession>();
const socketToSession = new Map<string, string>();

export function registerUser(socket: Socket) {
  activeUsers.set(socket.id, socket);
}

export function unregisterUser(socketId: string) {
  activeUsers.delete(socketId);
  const sessionId = socketToSession.get(socketId);
  if (sessionId) {
    endSession(sessionId);
  }
}

export function getSocketById(userId: string) {
  return activeUsers.get(userId) ?? null;
}

export function isUserBusy(userId: string) {
  return socketToSession.has(userId);
}

export function createSession(requesterId: string, responderId: string) {
  const sessionId = `${requesterId}_${responderId}_${Date.now()}`;
  const session: ChatSession = {
    sessionId,
    participants: [requesterId, responderId],
    history: []
  };
  sessions.set(sessionId, session);
  socketToSession.set(requesterId, sessionId);
  socketToSession.set(responderId, sessionId);
  return session;
}

export function endSession(sessionId: string) {
  const session = sessions.get(sessionId);
  if (!session) return;

  session.participants.forEach((participant) => {
    socketToSession.delete(participant);
  });

  sessions.delete(sessionId);
}

export function getSessionForUser(userId: string) {
  const sessionId = socketToSession.get(userId);
  if (!sessionId) return null;
  return sessions.get(sessionId) ?? null;
}

export function appendMessage(sessionId: string, message: ChatMessage) {
  const session = sessions.get(sessionId);
  if (!session) return;
  session.history.push(message);
}

export function getSessionHistory(sessionId: string) {
  return sessions.get(sessionId)?.history ?? [];
}

export function getActiveUserIds() {
  return Array.from(activeUsers.keys());
}
