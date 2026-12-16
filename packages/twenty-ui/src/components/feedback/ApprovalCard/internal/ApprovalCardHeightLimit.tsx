import { type CSSProperties } from 'react';

import { type ApprovalCardHeightLimitProps } from '../types/ApprovalCardHeightLimitProps';

export const ApprovalCardHeightLimit = ({
  maxHeight,
  children,
}: ApprovalCardHeightLimitProps) => (
  <div
    style={
      {
        '--approval-card-max-height': maxHeight,
        '--approval-card-content-overflow': 'auto',
      } as CSSProperties
    }
  >
    {children}
  </div>
);
