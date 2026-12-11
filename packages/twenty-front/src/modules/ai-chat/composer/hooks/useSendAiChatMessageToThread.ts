import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS } from '@/ai-chat/composer/constants/AiChatNewThreadDefaultRecipients';
import { useOptimisticallyRestoreOnSend } from '@/ai-chat/composer/hooks/useOptimisticallyRestoreOnSend';
import { useWarnAboutParticipantMentionsNotAdded } from '@/ai-chat/composer/hooks/useWarnAboutParticipantMentionsNotAdded';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatThreadReplyUnconfirmedFirstMessageFamilyState } from '@/ai-chat/composer/states/aiChatThreadReplyUnconfirmedFirstMessageFamilyState';
import { type AiChatMessageToSend } from '@/ai-chat/composer/types/AiChatMessageToSend';
import { createOptimisticAiChatUserMessage } from '@/ai-chat/composer/utils/createOptimisticAiChatUserMessage';
import { getConversationTargetsFromSerializedDocument } from '@/ai-chat/composer/utils/getConversationTargetsFromSerializedDocument';
import { isAiChatInstanceShowingThread } from '@/ai-chat/composer/utils/isAiChatInstanceShowingThread';
import { restoreAiChatComposerAfterFailedSend } from '@/ai-chat/composer/utils/restoreAiChatComposerAfterFailedSend';
import { useGetBrowsingContext } from '@/ai-chat/hooks/useGetBrowsingContext';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { aiChatThreadReplyIsSendingFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyIsSendingFamilyState';
import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { aiChatThreadIsFetchingMessagesFamilyState } from '@/ai-chat/states/server/aiChatThreadIsFetchingMessagesFamilyState';
import { useAttachAiChatThreadToRecord } from '@/ai-chat/threads/hooks/useAttachAiChatThreadToRecord';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { cancelPendingAiChatToolCallApprovals } from '@/ai-chat/tool-calls/utils/cancelPendingAiChatToolCallApprovals';
import { getPendingAiChatToolCallApprovals } from '@/ai-chat/tool-calls/utils/getPendingAiChatToolCallApprovals';
import { isAiChatCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatCreditsExhaustedError';
import { markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted } from '@/ai-chat/usage/utils/markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted';
import { endAiChatReplyStatus } from '@/ai-chat/utils/endAiChatReplyStatus';
import { getAiChatModelIdForRequest } from '@/ai-chat/utils/getAiChatModelIdForRequest';
import { getAiChatReplyStatusUnlessStreaming } from '@/ai-chat/utils/getAiChatReplyStatusUnlessStreaming';
import { refetchAiChatThreadMessages } from '@/ai-chat/utils/refetchAiChatThreadMessages';
import { toAiChatError } from '@/ai-chat/utils/toAiChatError';
import { buildAiChatApplicationRequestContext } from '@/ai-chat/utils/buildAiChatApplicationRequestContext';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { aiModelsState } from '@/client-config/states/aiModelsState';
import { markWorkspaceCreditsExhausted } from '@/workspace/utils/updateWorkspaceResourceCreditCap';
import { SendChatMessageDocument } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';
import { logError } from '~/utils/logError';

export const useSendAiChatMessageToThread = () => {
  const { getBrowsingContext } = useGetBrowsingContext();
  const { applyOptimisticRestore } = useOptimisticallyRestoreOnSend();
  const { attachChatThreadToRecord } = useAttachAiChatThreadToRecord();
  const { warnAboutParticipantMentionsNotAdded } =
    useWarnAboutParticipantMentionsNotAdded();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();
  const apolloClient = useApolloClient();
  const store = useStore();

  const sendAiChatMessageToThread = useCallback(
    async ({
      threadId,
      isNewChat,
      isDirectMessage,
      newThreadRecipients,
      serializedContentToSend,
      contentToSend,
      attachments,
      participantMentions,
      initialRecipients,
      isAssistantMentioned,
      channelId,
      quotedMessageId,
      instanceId,
      onThreadChange,
      senderApplicationAccessToken,
    }: AiChatMessageToSend) => {
      const isSendingMessageAtom =
        aiChatThreadReplyIsSendingFamilyState.atomFamily({ threadId });
      const fileIds = attachments.map(({ fileId }) => fileId);
      const unconfirmedFirstMessageAtom =
        aiChatThreadReplyUnconfirmedFirstMessageFamilyState.atomFamily(
          threadId,
        );
      const unconfirmedFirstMessage = isNewChat
        ? store.get(unconfirmedFirstMessageAtom)
        : null;
      const messageId =
        unconfirmedFirstMessage?.text === contentToSend &&
        isDeeplyEqual(unconfirmedFirstMessage.fileIds, fileIds)
          ? unconfirmedFirstMessage.messageId
          : v4();
      const optimisticMessageCreatedAt = new Date().toISOString();
      const rollbackOptimisticRestore = applyOptimisticRestore({
        threadId,
        optimisticUpdatedAt: optimisticMessageCreatedAt,
      });

      const messagesAtom = aiChatThreadDisplayedMessagesFamilyState.atomFamily({
        threadId,
      });
      const errorAtom = aiChatThreadReplyErrorFamilyState.atomFamily({
        threadId,
      });
      const replyStatusAtom = aiChatThreadReplyStatusFamilyState.atomFamily({
        threadId,
      });
      const removeOptimisticUserMessage = () => {
        store.set(messagesAtom, (messages) =>
          messages.filter((message) => message.id !== messageId),
        );
        store.set(
          replyStatusAtom,
          endAiChatReplyStatus('awaiting-first-chunk'),
        );
      };

      store.set(messagesAtom, (messages) => [
        ...messages,
        createOptimisticAiChatUserMessage({
          messageId,
          text: contentToSend,
          attachments,
          createdAt: optimisticMessageCreatedAt,
          senderWorkspaceMemberId: store.get(currentWorkspaceMemberState.atom)
            ?.id,
        }),
      ]);
      store.set(errorAtom, null);
      store.set(
        replyStatusAtom,
        getAiChatReplyStatusUnlessStreaming('awaiting-first-chunk'),
      );

      const fileAttachments = attachments.map((file) => ({
        id: file.fileId,
        filename: file.filename,
      }));

      const pendingApprovalToolCallIdsAtSend =
        getPendingAiChatToolCallApprovals(store.get(messagesAtom)).map(
          ({ toolCallId }) => toolCallId,
        );

      store.set(isSendingMessageAtom, true);

      try {
        const { data } = await apolloClient.mutate({
          mutation: SendChatMessageDocument,
          variables: {
            threadId,
            text: contentToSend,
            messageId,
            browsingContext: isDirectMessage ? null : getBrowsingContext(),
            modelId: isDirectMessage
              ? undefined
              : getAiChatModelIdForRequest(store),
            fileAttachments:
              fileAttachments.length > 0 ? fileAttachments : undefined,
            mentionedWorkspaceMemberIds:
              participantMentions.length > 0
                ? participantMentions.map(
                    ({ workspaceMemberId }) => workspaceMemberId,
                  )
                : undefined,
            channelId,
            shouldAssistantReply: isNonEmptyArray(
              store.get(aiModelsState.atom),
            ),
            isAssistantParticipant: newThreadRecipients?.isAssistantParticipant,
            isAssistantMentioned,
            recipientWorkspaceMemberIds: isDefined(newThreadRecipients)
              ? initialRecipients.map(
                  ({ workspaceMemberId }) => workspaceMemberId,
                )
              : undefined,
            quotedMessageId,
          },
          context: isDefined(senderApplicationAccessToken)
            ? buildAiChatApplicationRequestContext(senderApplicationAccessToken)
            : undefined,
        });

        const isAssistantReplying =
          data?.sendChatMessage.queued ||
          isDefined(data?.sendChatMessage.streamId);

        if (isDefined(data?.sendChatMessage.streamId)) {
          store.set(messagesAtom, (messages) =>
            cancelPendingAiChatToolCallApprovals({
              messages,
              toolCallIds: pendingApprovalToolCallIdsAtSend,
            }),
          );
        }

        if (isAssistantReplying) {
          markWorkspaceCreditsAvailableUnlessAiChatCreditsExhausted({
            store,
            threadId,
          });
        } else {
          store.set(
            replyStatusAtom,
            endAiChatReplyStatus('awaiting-first-chunk'),
          );
          store.set(
            aiChatThreadIsFetchingMessagesFamilyState.atomFamily({ threadId }),
            true,
          );
        }

        if (!isDirectMessage) {
          for (const conversationTarget of getConversationTargetsFromSerializedDocument(
            serializedContentToSend,
          )) {
            void attachChatThreadToRecord({ threadId, ...conversationTarget });
          }
        }
        void warnAboutParticipantMentionsNotAdded({
          threadId,
          participantMentions,
          initialRecipients,
          addedWorkspaceMemberIds: [
            ...(data?.sendChatMessage.mentionedParticipantWorkspaceMemberIds ??
              []),
            ...(data?.sendChatMessage.recipientParticipantWorkspaceMemberIds ??
              []),
          ],
        }).catch(logError);

        if (data?.sendChatMessage.queued) {
          removeOptimisticUserMessage();
        }

        if (isNewChat) {
          await refreshAiChatThreadPermissions([threadId]);
          store.set(newAiChatThreadIdState.atom, v4());
          store.set(unconfirmedFirstMessageAtom, null);
          store.set(
            aiChatComposerNewThreadRecipientsFamilyState.atomFamily(threadId),
            AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS,
          );

          if (isAiChatInstanceShowingThread({ store, instanceId, threadId })) {
            onThreadChange(threadId);
          }
        }

        refetchAiChatThreadMessages(threadId);
      } catch (error) {
        rollbackOptimisticRestore();

        if (isNewChat) {
          store.set(unconfirmedFirstMessageAtom, {
            messageId,
            text: contentToSend,
            fileIds,
          });
        }

        removeOptimisticUserMessage();
        refetchAiChatThreadMessages(threadId);
        store.set(errorAtom, toAiChatError(error));

        if (isAiChatCreditsExhaustedError(error)) {
          store.set(currentWorkspaceState.atom, markWorkspaceCreditsExhausted);
        }

        restoreAiChatComposerAfterFailedSend({
          store,
          threadId,
          serializedContent: serializedContentToSend,
          attachments,
          quotedMessageId,
        });
      } finally {
        store.set(isSendingMessageAtom, false);
      }
    },
    [
      store,
      getBrowsingContext,
      refreshAiChatThreadPermissions,
      apolloClient,
      applyOptimisticRestore,
      attachChatThreadToRecord,
      warnAboutParticipantMentionsNotAdded,
    ],
  );

  return { sendAiChatMessageToThread };
};
