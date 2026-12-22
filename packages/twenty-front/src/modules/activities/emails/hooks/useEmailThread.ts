import { useCallback, useEffect, useState } from 'react';

import { fetchAllThreadMessagesOperationSignatureFactory } from '@/activities/emails/graphql/operation-signatures/factories/fetchAllThreadMessagesOperationSignatureFactory';
import { useMessageThreadChannel } from '@/activities/emails/hooks/useMessageThreadChannel';
import { useReplyConnectedAccount } from '@/activities/emails/hooks/useReplyConnectedAccount';
import { type EmailThread } from '@/activities/emails/types/EmailThread';
import { type EmailThreadMessage } from '@/activities/emails/types/EmailThreadMessage';
import { type EmailThreadMessageParticipant } from '@/activities/emails/types/EmailThreadMessageParticipant';
import { type EmailThreadMessageWithSender } from '@/activities/emails/types/EmailThreadMessageWithSender';
import { type MessageChannelMessageAssociation } from '@/activities/emails/types/MessageChannelMessageAssociation';
import { isChatTimelineThreadChannel } from '@/activities/emails/utils/isChatTimelineThreadChannel';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { useMyMessageChannels } from '@/settings/accounts/hooks/useMyMessageChannels';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { isFetchingMoreRecordsFamilyState } from '@/object-record/states/isFetchingMoreRecordsFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import {
  StandardObjectNameSingular,
  MessageParticipantRole,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const useEmailThread = (threadId: string | null) => {
  const { upsertRecordsInStore } = useUpsertRecordsInStore();
  const { channels: viewerMessageChannels } = useMyMessageChannels();

  const { record: thread, loading: threadRecordLoading } =
    useFindOneRecord<EmailThread>({
      objectNameSingular: StandardObjectNameSingular.MessageThread,
      objectRecordId: threadId ?? '',
      recordGqlFields: {
        id: true,
      },
    });

  useEffect(() => {
    if (thread) {
      upsertRecordsInStore({ partialRecords: [thread] });
    }
  }, [thread, upsertRecordsInStore]);

  const { messageThreadChannel, messageThreadChannelLoading } =
    useMessageThreadChannel(threadId ?? '', { skip: !threadId });

  // A chat opens on its latest messages and loads older ones on demand
  const isNewestFirst = isChatTimelineThreadChannel(messageThreadChannel);

  const FETCH_ALL_MESSAGES_OPERATION_SIGNATURE =
    fetchAllThreadMessagesOperationSignatureFactory({
      messageThreadId: threadId,
      isNewestFirst,
    });

  const {
    records: fetchedMessages,
    loading: messagesLoading,
    fetchMoreRecords,
    hasNextPage,
    refetch: refetchMessages,
    queryIdentifier: messagesQueryIdentifier,
  } = useFindManyRecords<EmailThreadMessage>({
    limit: FETCH_ALL_MESSAGES_OPERATION_SIGNATURE.variables.limit,
    filter: FETCH_ALL_MESSAGES_OPERATION_SIGNATURE.variables.filter,
    objectNameSingular:
      FETCH_ALL_MESSAGES_OPERATION_SIGNATURE.objectNameSingular,
    orderBy: FETCH_ALL_MESSAGES_OPERATION_SIGNATURE.variables.orderBy,
    recordGqlFields: FETCH_ALL_MESSAGES_OPERATION_SIGNATURE.fields,
    skip: !threadId || messageThreadChannelLoading,
  });

  const isFetchingMoreRecords = useAtomFamilyStateValue(
    isFetchingMoreRecordsFamilyState,
    messagesQueryIdentifier,
  );

  const messages = isNewestFirst
    ? fetchedMessages.toReversed()
    : fetchedMessages;

  // Oldest first, the latest message only comes with the last page
  const isLatestMessageLoaded =
    isNewestFirst || (!messagesLoading && !hasNextPage);
  const lastMessageId = isLatestMessageLoaded
    ? (messages.at(-1)?.id ?? null)
    : null;

  const fetchMoreMessages = useCallback(() => {
    if (!messagesLoading && hasNextPage) {
      fetchMoreRecords();
    }
  }, [fetchMoreRecords, messagesLoading, hasNextPage]);

  const { records: messageSenders } =
    useFindManyRecords<EmailThreadMessageParticipant>({
      limit: FETCH_ALL_MESSAGES_OPERATION_SIGNATURE.variables.limit,
      filter: {
        messageId: {
          in: messages.map(({ id }) => id),
        },
        role: {
          eq: MessageParticipantRole.FROM,
        },
      },
      objectNameSingular: StandardObjectNameSingular.MessageParticipant,
      recordGqlFields: {
        id: true,
        role: true,
        displayName: true,
        messageId: true,
        handle: true,
        person: true,
        workspaceMember: true,
      },
      skip: messages.length === 0,
    });

  const {
    records: messageChannelMessageAssociations,
    loading: messageChannelMessageAssociationLoading,
  } = useFindManyRecords<MessageChannelMessageAssociation>({
    filter: {
      messageId: {
        eq: lastMessageId ?? '',
      },
    },
    objectNameSingular:
      StandardObjectNameSingular.MessageChannelMessageAssociation,
    recordGqlFields: {
      id: true,
      messageId: true,
      messageChannelId: true,
      messageThreadExternalId: true,
      messageExternalId: true,
    },
    skip: !isDefined(lastMessageId),
  });

  const viewerMessageChannelIds = new Set(
    viewerMessageChannels.map(({ id }) => id),
  );

  const lastMessageAssociations = messageChannelMessageAssociations.filter(
    ({ messageId }) => messageId === lastMessageId,
  );

  const resolvedLastMessageAssociation =
    lastMessageAssociations.find(({ messageChannelId }) =>
      viewerMessageChannelIds.has(messageChannelId),
    ) ?? lastMessageAssociations[0];

  // Otherwise the chat composer unmounts while a new message's association loads
  const [previousLastMessageAssociation, setPreviousLastMessageAssociation] =
    useState<{
      threadId: string | null;
      association: MessageChannelMessageAssociation;
    } | null>(null);

  if (
    isDefined(resolvedLastMessageAssociation) &&
    (previousLastMessageAssociation?.association.id !==
      resolvedLastMessageAssociation.id ||
      previousLastMessageAssociation.threadId !== threadId)
  ) {
    setPreviousLastMessageAssociation({
      threadId,
      association: resolvedLastMessageAssociation,
    });
  }

  const lastMessageAssociation =
    resolvedLastMessageAssociation ??
    (previousLastMessageAssociation?.threadId === threadId
      ? previousLastMessageAssociation.association
      : undefined);
  const messageThreadExternalId =
    lastMessageAssociation?.messageThreadExternalId ?? null;
  const lastMessageExternalId =
    lastMessageAssociation?.messageExternalId ?? null;
  const lastMessageChannelId = lastMessageAssociation?.messageChannelId ?? null;

  const {
    connectedAccountId,
    connectedAccountHandle,
    connectedAccountProvider,
    messageChannelHandle,
    loading: replyConnectedAccountLoading,
  } = useReplyConnectedAccount(lastMessageChannelId);

  const messagesWithSender: EmailThreadMessageWithSender[] = messages.map(
    (message) => ({
      ...message,
      sender:
        messageSenders.find(
          (messageSender) => messageSender.messageId === message.id,
        ) ??
        message.messageParticipants.find(
          (participant) => participant.role === MessageParticipantRole.FROM,
        ),
    }),
  );

  const messageChannelLoading =
    replyConnectedAccountLoading || messageChannelMessageAssociationLoading;

  return {
    thread,
    messages: messagesWithSender,
    messageThreadExternalId,
    connectedAccountId,
    connectedAccountHandle,
    connectedAccountProvider,
    messageChannelHandle,
    threadLoading:
      threadRecordLoading || messageThreadChannelLoading || messagesLoading,
    isFetchingMoreMessages: isFetchingMoreRecords,
    messageChannelLoading,
    lastMessageExternalId,
    lastMessageChannelId,
    fetchMoreMessages,
    refetchMessages,
  };
};
