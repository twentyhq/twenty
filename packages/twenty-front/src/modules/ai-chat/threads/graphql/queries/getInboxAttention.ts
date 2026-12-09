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
        count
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
