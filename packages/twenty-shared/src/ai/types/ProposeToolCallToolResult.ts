import { type ProposeToolCallToolStatus } from '@/ai/types/ProposeToolCallToolStatus';
import { type ProposedToolCall } from '@/ai/types/ProposedToolCall';

export type ProposeToolCallToolResult = {
  status: ProposeToolCallToolStatus;
  proposal: ProposedToolCall;
  // what an approval waiting to run will run; proposal stays as proposed since the answer is checked against it
  approvedProposal?: ProposedToolCall;
  isPostedByWorkflow?: boolean;
  decidedByWorkspaceMemberId?: string;
  feedback?: string;
  error?: string;
  output?: unknown;
};
