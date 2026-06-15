export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface ChatSession {
  sessionId: string;
  peerId: string;
  messages: ChatMessage[];
}
