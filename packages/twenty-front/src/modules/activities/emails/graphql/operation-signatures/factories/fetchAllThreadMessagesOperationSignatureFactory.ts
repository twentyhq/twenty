import { StandardObjectNameSingular } from 'twenty-shared/types';
import { type RecordGqlOperationSignatureFactory } from '@/object-record/graphql/types/RecordGqlOperationSignatureFactory';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';

type FetchAllThreadMessagesOperationSignatureFactory = {
  messageThreadId: string | null;
};

export const fetchAllThreadMessagesOperationSignatureFactory: RecordGqlOperationSignatureFactory<
  FetchAllThreadMessagesOperationSignatureFactory
> = ({ messageThreadId }: FetchAllThreadMessagesOperationSignatureFactory) => ({
  objectNameSingular: StandardObjectNameSingular.Message,
  variables: {
    filter: {
      messageThreadId: {
        eq: messageThreadId || '',
      },
    },
    // The first page must hold the latest messages, older ones load on demand
    orderBy: [
      {
        receivedAt: 'DescNullsFirst',
      },
    ],
    limit: QUERY_MAX_RECORDS,
  },
  fields: {
    id: true,
    __typename: true,
    createdAt: true,
    headerMessageId: true,
    subject: true,
    text: true,
    receivedAt: true,
    isDraft: true,
    isEdited: true,
    attachments: {
      id: true,
      file: true,
    },
    messageThread: {
      id: true,
    },
    messageParticipants: {
      id: true,
      role: true,
      displayName: true,
      handle: true,
      person: true,
      workspaceMember: true,
    },
    messageChannelMessageAssociations: {
      id: true,
      messageChannelId: true,
      direction: true,
    },
  },
});
