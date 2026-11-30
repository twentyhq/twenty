import { type ProposeToolCallToolResult } from 'twenty-shared/ai';

export type ChatToolStep = {
  toolCallId: string;
  toolName: string;
  input: unknown;
  state: string;
};

export type ChatPartBlock =
  | { type: 'text'; key: string; text: string }
  | { type: 'steps'; key: string; steps: ChatToolStep[] }
  | {
      type: 'approval';
      key: string;
      toolCallId: string;
      result: ProposeToolCallToolResult;
    };
