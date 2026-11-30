import {
  type AskQuestionResponse,
  type ToolCallApprovalResponse,
} from 'twenty-shared/ai';

// Approvals and questions are both answered through answerToolCall, each with its own shape
export type PendingToolCallResponse =
  | ToolCallApprovalResponse
  | AskQuestionResponse;
