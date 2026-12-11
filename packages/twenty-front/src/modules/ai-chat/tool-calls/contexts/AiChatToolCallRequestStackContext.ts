import { createContext, type ReactElement } from 'react';

type AiChatToolCallRequestStackContextValue = {
  pager: ReactElement | null;
};

export const AiChatToolCallRequestStackContext =
  createContext<AiChatToolCallRequestStackContextValue>({
    pager: null,
  });
