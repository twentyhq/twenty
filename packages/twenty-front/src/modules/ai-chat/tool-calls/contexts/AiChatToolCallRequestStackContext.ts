import { createContext, type ReactNode } from 'react';

type AiChatToolCallRequestStackContextValue = {
  pager: ReactNode;
};

export const AiChatToolCallRequestStackContext =
  createContext<AiChatToolCallRequestStackContextValue>({
    pager: null,
  });
