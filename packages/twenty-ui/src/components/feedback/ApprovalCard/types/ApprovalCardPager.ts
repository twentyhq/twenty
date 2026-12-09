import { type ReactNode } from 'react';

import { type CountPagerProps } from '@ui/components/navigation/CountPager/types/CountPagerProps';

export type ApprovalCardPager = Pick<
  CountPagerProps,
  | 'index'
  | 'count'
  | 'onIndexChange'
  | 'positionText'
  | 'previousLabel'
  | 'nextLabel'
  | 'disabled'
  | 'aria-label'
> & {
  tooltip?: ReactNode;
};
