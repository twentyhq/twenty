import { ApprovalCardPagerContext } from './internal/ApprovalCardPagerContext';
import { type ApprovalCardPagerProviderProps } from './types/ApprovalCardPagerProviderProps';

export const ApprovalCardPagerProvider = ({
  pager,
  children,
}: ApprovalCardPagerProviderProps) => (
  <ApprovalCardPagerContext.Provider value={pager}>
    {children}
  </ApprovalCardPagerContext.Provider>
);
