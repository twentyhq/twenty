import { createContext } from 'react';

import { type ApprovalCardHeaderDragContextValue } from './ApprovalCardHeaderDragContextValue';

export const ApprovalCardHeaderDragContext = createContext<
  ApprovalCardHeaderDragContextValue | undefined
>(undefined);
