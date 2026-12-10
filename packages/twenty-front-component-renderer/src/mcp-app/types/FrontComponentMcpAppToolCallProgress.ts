import { type FrontComponentToolCall } from 'twenty-sdk/front-component';

// The call's id and name come from the host context, which can arrive after the first tool event
export type FrontComponentMcpAppToolCallProgress = Omit<
  FrontComponentToolCall,
  'toolCallId' | 'toolName'
>;
