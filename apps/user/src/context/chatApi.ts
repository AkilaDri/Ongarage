import { createContext, useContext } from 'react';
import type { ChatApi } from './ChatContext';

// Kept apart from ChatContext so the components that only call `useChat` do not import the provider, which imports them (a require cycle).
export const ChatApiContext = createContext<ChatApi | null>(null);

export const useChat = () => {
  const ctx = useContext(ChatApiContext);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
};
