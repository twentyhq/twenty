import { type Context, createContext } from 'react';

import { type ApprovalCardPager } from '../types/ApprovalCardPager';

const APPROVAL_CARD_PAGER_CONTEXT_KEY = '__twentyUiApprovalCardPagerContext__';

type ApprovalCardPagerContextRegistry = {
  [APPROVAL_CARD_PAGER_CONTEXT_KEY]?: Context<ApprovalCardPager | null>;
};

// The mount wrapper of a front component provides the pager without importing
// twenty-ui, so both sides reach the same context through this global key.
const approvalCardPagerContextRegistry =
  globalThis as ApprovalCardPagerContextRegistry;

export const ApprovalCardPagerContext = (approvalCardPagerContextRegistry[
  APPROVAL_CARD_PAGER_CONTEXT_KEY
] ??= createContext<ApprovalCardPager | null>(null));
