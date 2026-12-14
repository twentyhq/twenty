import { type CSSProperties } from 'react';

// A stack sets the limit once, above all mounted card drafts.
export const getApprovalCardScrollStyle = (
  maxHeight: string,
): CSSProperties & {
  '--approval-card-max-height': string;
  '--approval-card-content-overflow': 'auto';
} => ({
  '--approval-card-max-height': maxHeight,
  '--approval-card-content-overflow': 'auto',
});
