import { type ReactNode } from 'react';

import { type ApprovalCardPager } from './ApprovalCardPager';

export type ApprovalCardPagerProviderProps = {
  pager: ApprovalCardPager | null;
  children: ReactNode;
};
