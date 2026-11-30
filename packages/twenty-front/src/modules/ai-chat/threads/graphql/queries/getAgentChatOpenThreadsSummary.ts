import { gql } from '@apollo/client';

export const GET_INBOX_OPEN_THREADS_SUMMARY = gql`
  query GetAgentChatOpenThreadsSummary {
    agentChatOpenThreadsSummary {
      openThreadCount
      unreadOpenThreadCount
      unreadTriageThreadCount
      needsInputThreadCount
      mentionThreadCount
      assignedToMeThreadCount
      assignedThreadCount
      unassignedThreadCount
      hasUnreadOpenThread
      hasUnreadMentionThread
      hasUnreadAssignedThread
      hasUnreadNeedsInputThread
      hasUnreadDirectMessageThread
    }
  }
`;
