import { createContext } from 'react';

type AiChatApprovalPagerContextValue = {
  container: HTMLDivElement;
  isCompact: boolean;
};

export const AiChatApprovalPagerContext =
  createContext<AiChatApprovalPagerContextValue | null>(null);
