import { type CSSProperties } from 'react';

import { type ApprovalCardHeightLimitProps } from '../types/ApprovalCardHeightLimitProps';

export const ApprovalCardHeightLimit = ({
  maxHeight,
  children,
}: ApprovalCardHeightLimitProps) => {
  const heightLimitStyle: CSSProperties &
    Record<`--approval-card-${string}`, string> = {
    '--approval-card-max-height': maxHeight,
    '--approval-card-content-overflow': 'auto',
  };

  return <div style={heightLimitStyle}>{children}</div>;
};
