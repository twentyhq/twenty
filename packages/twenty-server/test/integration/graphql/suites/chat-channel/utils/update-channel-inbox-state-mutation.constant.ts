import { parse } from 'graphql';

export const UPDATE_CHANNEL_INBOX_STATE = parse(
  'mutation UpdateChannelInboxState($threadIds: [UUID!]!, $action: AgentChatInboxAction!, $snoozedUntil: DateTime) { updateAgentChatThreadChannelInboxState(threadIds: $threadIds, action: $action, snoozedUntil: $snoozedUntil) }',
);
