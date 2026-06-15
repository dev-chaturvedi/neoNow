import { describe, expect, it } from 'vitest';
import { appendMessage, createSession, endSession, getSessionForUser, isUserBusy, registerUser, unregisterUser } from './sessionManager';

describe('sessionManager', () => {
  it('creates and cleans a session correctly', () => {
    const fakeSocket1 = { id: 'user1' } as any;
    const fakeSocket2 = { id: 'user2' } as any;
    registerUser(fakeSocket1);
    registerUser(fakeSocket2);

    expect(isUserBusy('user1')).toBe(false);

    const session = createSession('user1', 'user2');

    expect(session.participants).toEqual(['user1', 'user2']);
    expect(isUserBusy('user1')).toBe(true);

    appendMessage(session.sessionId, {
      id: 'msg1',
      senderId: 'user1',
      text: 'hello',
      createdAt: new Date().toISOString()
    });

    const activeSession = getSessionForUser('user2');
    expect(activeSession?.history).toHaveLength(1);

    endSession(session.sessionId);
    expect(isUserBusy('user1')).toBe(false);
  });

  it('removes session when a connected user is unregistered', () => {
    const fakeSocket1 = { id: 'user1' } as any;
    const fakeSocket2 = { id: 'user2' } as any;
    registerUser(fakeSocket1);
    registerUser(fakeSocket2);

    const session = createSession('user1', 'user2');
    expect(isUserBusy('user1')).toBe(true);
    expect(isUserBusy('user2')).toBe(true);

    unregisterUser('user1');

    expect(isUserBusy('user1')).toBe(false);
    expect(isUserBusy('user2')).toBe(false);
    expect(getSessionForUser('user2')).toBeNull();
    expect(getSessionForUser('user1')).toBeNull();
  });
});
