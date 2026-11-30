import { type ProposeToolCallToolResult } from 'twenty-shared/ai';

export type ChatToolStep = {
  toolCallId: string;
  toolName: string;
  input: unknown;
  state: string;
};

// What an assistant message renders: its text, the tool calls between it, and approvals
export type ChatPartBlock =
  | { type: 'text'; key: string; text: string }
  | { type: 'steps'; key: string; steps: ChatToolStep[] }
  | {
      type: 'approval';
      key: string;
      toolCallId: string;
      result: ProposeToolCallToolResult;
    };
