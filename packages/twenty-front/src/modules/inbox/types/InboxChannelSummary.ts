import { type AgentChatChannelSummary as InboxChannelSummaryRow } from '~/generated-metadata/graphql';

export type InboxChannelSummary = Pick<
  InboxChannelSummaryRow,
  | 'openCount'
  | 'needsInputCount'
  | 'mentionedCount'
  | 'assignedToMeCount'
  | 'assignedCount'
  | 'unassignedCount'
  | 'snoozedCount'
  | 'doneCount'
>;
