import { type AgentChatChannelSummary as InboxChannelSummaryRow } from '~/generated-metadata/graphql';

export type InboxChannelSummary = Pick<
  InboxChannelSummaryRow,
  | 'openCount'
  | 'unreadOpenCount'
  | 'hasUnreadOpenNeedingYou'
  | 'needsInputCount'
  | 'mentionedCount'
  | 'hasUnreadOpen'
  | 'assignedToMeCount'
  | 'assignedCount'
  | 'unassignedCount'
  | 'snoozedCount'
  | 'doneCount'
>;
