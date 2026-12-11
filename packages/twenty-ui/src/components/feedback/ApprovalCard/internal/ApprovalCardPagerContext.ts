import { type Context, createContext } from 'react';

import { type ApprovalCardPager } from '../types/ApprovalCardPager';

declare global {
  var __twentyUiApprovalCardPagerContext__:
    | Context<ApprovalCardPager | null>
    | undefined;
}

export const ApprovalCardPagerContext =
  (globalThis.__twentyUiApprovalCardPagerContext__ ??=
    createContext<ApprovalCardPager | null>(null));
