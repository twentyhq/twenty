import { type ProposedToolCall } from 'twenty-shared/ai';

export type AiChatPendingRecordApproval = {
  toolCallId: string;
  proposal: Extract<
    ProposedToolCall,
    { template: 'recordCreate' | 'recordUpdate' | 'recordDelete' }
  >;
};
