import { type ApprovalCardHeaderDragProps } from '../types/ApprovalCardHeaderDragProps';

import { ApprovalCardHeaderDragContext } from './ApprovalCardHeaderDragContext';

export const ApprovalCardHeaderDrag = ({
  children,
  ...headerDrag
}: ApprovalCardHeaderDragProps) => (
  <ApprovalCardHeaderDragContext.Provider value={headerDrag}>
    {children}
  </ApprovalCardHeaderDragContext.Provider>
);
