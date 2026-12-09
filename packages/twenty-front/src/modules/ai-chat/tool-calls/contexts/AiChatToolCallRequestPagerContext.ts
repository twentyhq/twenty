import { createContext } from 'react';
import { type ApprovalCardPager } from 'twenty-ui/components/feedback';

export const AiChatToolCallRequestPagerContext =
  createContext<ApprovalCardPager | null>(null);
