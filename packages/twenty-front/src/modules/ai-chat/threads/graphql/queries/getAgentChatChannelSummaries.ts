import { gql } from '@apollo/client';

export const GET_INBOX_CHANNEL_SUMMARIES = gql`
  query GetAgentChatChannelSummaries {
    agentChatChannelSummaries {
      channelId
      openCount
      unreadOpenCount
      hasUnreadOpenNeedingYou
      needsInputCount
      mentionedCount
      hasUnreadOpen
      assignedToMeCount
      assignedCount
      unassignedCount
      snoozedCount
      doneCount
    }
  }
`;
