import gql from 'graphql-tag';

export const stopInboxStreamOperationFactory = ({
  threadId,
}: {
  threadId: string;
}) => ({
  query: gql`
    mutation StopSharedConversation($threadId: UUID!) {
      stopAgentChatStream(threadId: $threadId)
    }
  `,
  variables: { threadId },
});
