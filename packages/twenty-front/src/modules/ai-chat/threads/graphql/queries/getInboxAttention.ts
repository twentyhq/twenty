import { gql } from '@apollo/client';

export const GET_INBOX_ATTENTION = gql`
  query GetInboxAttention {
    inboxAttention {
      total {
        count
        level
      }
      triage {
        count
        level
      }
      channels {
        channelId
        count
        level
      }
      directMessages {
        threadId
        level
      }
      threads {
        threadId
        level
      }
      triageCounts {
        openCount
        needsInputCount
        mentionedCount
        assignedToMeCount
        assignedCount
        unassignedCount
      }
    }
  }
`;
