import { type ReactNode } from 'react';

export type AiChatApprovalReviewCell = {
  value: ReactNode;
  previousValue?: ReactNode;
  isPreviousValueEmpty?: boolean;
  isChanged?: boolean;
};
