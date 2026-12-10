import { type CountPagerProps } from '@ui/components/navigation/CountPager/types/CountPagerProps';

export type ApprovalCardPager = Pick<
  CountPagerProps,
  'index' | 'count' | 'onIndexChange' | 'disabled' | 'aria-label'
> &
  Partial<
    Pick<CountPagerProps, 'positionText' | 'previousLabel' | 'nextLabel'>
  > & {
    tooltip?: string;
  };
