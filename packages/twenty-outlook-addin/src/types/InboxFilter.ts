import { type AgentChatThreadPresetFilter } from 'twenty-shared/ai';

export type InboxFilter = Extract<
  AgentChatThreadPresetFilter,
  'active' | 'needsInput' | 'mentions' | 'assigned'
>;
