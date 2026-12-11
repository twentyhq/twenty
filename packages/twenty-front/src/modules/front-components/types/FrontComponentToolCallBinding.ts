import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { type ApprovalCardPager } from 'twenty-ui/components/feedback';

export type FrontComponentToolCallBinding = {
  toolCall: FrontComponentToolCall;
  onApprovalAnswer?: (response: ToolCallApprovalResponse) => void;
  requestPager?: Pick<
    ApprovalCardPager,
    'index' | 'count' | 'onIndexChange'
  > | null;
};
