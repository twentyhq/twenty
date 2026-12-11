import { type Context, createContext } from 'react';

import { type ApprovalCardPager } from '../types/ApprovalCardPager';

declare global {
  // Shared by key with the front component mount wrapper, which cannot import twenty-ui.
  var __twentyUiApprovalCardPagerContext__:
    | Context<ApprovalCardPager | null>
    | undefined;
}

export const ApprovalCardPagerContext =
  (globalThis.__twentyUiApprovalCardPagerContext__ ??=
    createContext<ApprovalCardPager | null>(null));
