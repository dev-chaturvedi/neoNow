import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { socketService } from '../services/socketService';
import { ChatPage } from '../pages/ChatPage';

type EventListener = (payload: unknown) => void;
const listeners = new Map<string, EventListener[]>();

const subscribeMock = vi.fn((event: string, callback: EventListener) => {
  listeners.set(event, [...(listeners.get(event) ?? []), callback]);
});

const unsubscribeMock = vi.fn((event: string, callback: EventListener) => {
  const current = listeners.get(event) ?? [];
  listeners.set(event, current.filter((listener) => listener !== callback));
});

describe('ChatPage', () => {
  beforeEach(() => {
    listeners.clear();
    vi.spyOn(socketService, 'getUserId').mockReturnValue('user-1');
    vi.spyOn(socketService, 'subscribe').mockImplementation(subscribeMock as unknown as typeof socketService.subscribe);
    vi.spyOn(socketService, 'unsubscribe').mockImplementation(unsubscribeMock as unknown as typeof socketService.unsubscribe);
    vi.spyOn(socketService, 'sendMessage').mockImplementation(() => undefined);
    vi.spyOn(socketService, 'leaveChat').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects to home when there is no active session', async () => {
    vi.spyOn(socketService, 'currentSession').mockReturnValue({ sessionId: '', peerId: '', messages: [] });

    render(
      <MemoryRouter initialEntries={['/chat']}>
        <Routes>
          <Route path="/" element={<div>Home</div>} />
          <Route path="/chat" element={<ChatPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('Home')).toBeInTheDocument());
  });

  it('sends a message and clears the input', () => {
    vi.spyOn(socketService, 'currentSession').mockReturnValue({ sessionId: 'session-1', peerId: 'peer-1', messages: [] });

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId('txt__messageInput'), { target: { value: 'Hello' } });
    fireEvent.click(screen.getByTestId('txt__sendMessageButton'));

    expect(socketService.sendMessage).toHaveBeenCalledWith('Hello');
    expect(screen.getByTestId('txt__messageInput')).toHaveValue('');
  });
});
