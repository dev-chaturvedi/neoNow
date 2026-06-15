import { io, Socket } from 'socket.io-client';
import type { ChatMessage } from '../types/chat';

export type SocketEvent =
  | 'registered'
  | 'incoming-chat-request'
  | 'chat-started'
  | 'chat-message'
  | 'chat-ended'
  | 'request-error'
  | 'chat-request-rejected';

interface SocketEventPayloads {
  registered: { userId: string };
  'incoming-chat-request': { fromId: string };
  'chat-started': { sessionId: string; peerId: string; messages: ChatMessage[] };
  'chat-message': ChatMessage;
  'chat-ended': undefined;
  'request-error': { message: string };
  'chat-request-rejected': { message: string };
}

type EventCallback<T extends SocketEvent> = (payload: SocketEventPayloads[T]) => void;

class SocketService {
  private socket: Socket | null = null;
  private userId = '';
  private sessionId = '';
  private peerId = '';
  private history: ChatMessage[] = [];
  private listeners = new Map<SocketEvent, Array<EventCallback<SocketEvent>>>();

  connect() {
    if (this.socket) return;
    this.socket = io('http://localhost:3055', { autoConnect: true });

    this.socket.on('connect', () => {
      this.socket?.emit('register');
    });

    this.socket.on('registered', (payload: { userId: string }) => {
      this.userId = payload.userId;
      this.emit('registered', payload);
    });

    this.socket.on('incoming-chat-request', (payload: { fromId: string }) => {
      this.emit('incoming-chat-request', payload);
    });

    this.socket.on('chat-started', (payload: { sessionId: string; peerId: string; history: ChatMessage[] }) => {
      this.sessionId = payload.sessionId;
      this.peerId = payload.peerId;
      this.history = payload.history ?? [];
      this.emit('chat-started', this.currentSession());
    });

    this.socket.on('chat-message', (payload: ChatMessage) => {
      this.history = [...this.history, payload];
      this.emit('chat-message', payload);
    });

    this.socket.on('chat-ended', () => {
      this.clearSession();
      this.emit('chat-ended', undefined);
    });

    this.socket.on('request-error', (payload: { message: string }) => {
      this.emit('request-error', payload);
    });

    this.socket.on('chat-request-rejected', (payload: { message: string }) => {
      this.emit('chat-request-rejected', payload);
    });

    this.socket.on('disconnect', () => {
      this.clearSession();
      this.userId = '';
      this.emit('request-error', { message: 'Disconnected from server.' });
    });
  }

  subscribe<T extends SocketEvent>(event: T, callback: EventCallback<T>) {
    const callbacks = this.listeners.get(event) ?? [];
    callbacks.push(callback as EventCallback<SocketEvent>);
    this.listeners.set(event, callbacks);
  }

  unsubscribe<T extends SocketEvent>(event: T, callback: EventCallback<T>) {
    const callbacks = this.listeners.get(event) ?? [];
    this.listeners.set(event, callbacks.filter((cb) => cb !== callback));
  }

  private emit<T extends SocketEvent>(event: T, payload: SocketEventPayloads[T]) {
    const callbacks = this.listeners.get(event) ?? [];
    callbacks.forEach((callback) => callback(payload as SocketEventPayloads[SocketEvent]));
  }

  getUserId() {
    return this.userId;
  }

  currentSession() {
    return {
      sessionId: this.sessionId,
      peerId: this.peerId,
      messages: this.history
    };
  }

  sendChatRequest(targetId: string) {
    this.socket?.emit('request-chat', { targetId });
  }

  acceptChatRequest(fromId: string) {
    this.socket?.emit('accept-chat', { fromId });
  }

  rejectChatRequest(fromId: string) {
    this.socket?.emit('reject-chat', { fromId });
  }

  sendMessage(text: string) {
    if (!this.sessionId) return;
    this.socket?.emit('chat-message', { sessionId: this.sessionId, text });
  }

  leaveChat() {
    if (!this.sessionId) return;
    this.socket?.emit('end-chat', { sessionId: this.sessionId });
    this.clearSession();
  }

  clearSession() {
    this.sessionId = '';
    this.peerId = '';
    this.history = [];
  }
}

export const socketService = new SocketService();
