import { createContext } from 'react';

import { type ApprovalCardPager } from '../types/ApprovalCardPager';

export const ApprovalCardPagerContext = createContext<
  ApprovalCardPager | null | undefined
>(undefined);
