export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface ChatSession {
  sessionId: string;
  participants: [string, string];
  history: ChatMessage[];
}
