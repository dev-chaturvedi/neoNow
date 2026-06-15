import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { socketService } from '../services/socketService';
import { HomePage } from '../pages/HomePage';

type EventListener = (payload: unknown) => void;
const listeners = new Map<string, EventListener[]>();

const subscribeMock = vi.fn((event: string, callback: EventListener) => {
  listeners.set(event, [...(listeners.get(event) ?? []), callback]);
});

const unsubscribeMock = vi.fn((event: string, callback: EventListener) => {
  const current = listeners.get(event) ?? [];
  listeners.set(event, current.filter((listener) => listener !== callback));
});

function emit(event: string, payload: unknown) {
  (listeners.get(event) ?? []).forEach((listener) => listener(payload));
}

describe('HomePage', () => {
  beforeEach(() => {
    listeners.clear();
    vi.spyOn(socketService, 'connect').mockImplementation(() => undefined);
    vi.spyOn(socketService, 'subscribe').mockImplementation(subscribeMock as unknown as typeof socketService.subscribe);
    vi.spyOn(socketService, 'unsubscribe').mockImplementation(unsubscribeMock as unknown as typeof socketService.unsubscribe);
    vi.spyOn(socketService, 'sendChatRequest').mockImplementation(() => undefined);
    vi.spyOn(socketService, 'acceptChatRequest').mockImplementation(() => undefined);
    vi.spyOn(socketService, 'rejectChatRequest').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows connection status and user ID after register event', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(socketService.connect).toHaveBeenCalled();

    act(() => {
      emit('registered', { userId: 'user-123' });
    });

    expect(screen.getByTestId('txt__connectionId')).toHaveTextContent('user-123');
    expect(screen.getByTestId('txt__statusMessage')).toHaveTextContent('Connected');
  });

  it('shows an invalid input message when the request ID is empty', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('txt__sendRequestButton'));

    expect(screen.getByTestId('txt__statusMessage')).toHaveTextContent('Enter a valid connection ID.');
    expect(socketService.sendChatRequest).not.toHaveBeenCalled();
  });

  it('displays an incoming request and accepts it', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    act(() => {
      emit('incoming-chat-request', { fromId: 'peer-222' });
    });

    expect(screen.getByTestId('txt__incomingRequest')).toHaveTextContent('Incoming request from peer-222');

    fireEvent.click(screen.getByTestId('txt__acceptButton'));

    expect(socketService.acceptChatRequest).toHaveBeenCalledWith('peer-222');
  });
});
