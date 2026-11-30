import {
  type AskQuestionResponse,
  type ToolCallApprovalResponse,
} from 'twenty-shared/ai';

export type PendingToolCallResponse =
  | ToolCallApprovalResponse
  | AskQuestionResponse;
