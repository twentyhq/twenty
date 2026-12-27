import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useCallback } from 'react';
import { useToast } from 'twenty-ui/components/feedback';

import { useLoadAiChatThread } from '@/ai-chat/threads/hooks/useLoadAiChatThread';
import { type AiChatParticipantMention } from '@/ai-chat/composer/types/AiChatParticipantMention';
import { getAiChatParticipantAdditionStatus } from '@/ai-chat/composer/utils/getAiChatParticipantAdditionStatus';
import { logError } from '~/utils/logError';

export const useWarnAboutParticipantMentionsNotAdded = () => {
  const { enqueueToast } = useToast();
  const { loadAiChatThread } = useLoadAiChatThread();

  const warnAboutParticipantMentionsNotAdded = useCallback(
    async ({
      threadId,
      initialRecipients,
      participantMentions,
      addedWorkspaceMemberIds,
    }: {
      threadId: string;
      initialRecipients: AiChatParticipantMention[];
      participantMentions: AiChatParticipantMention[];
      addedWorkspaceMemberIds: string[];
    }) => {
      const requestedParticipants = {
        initialRecipients,
        participantMentions,
        addedWorkspaceMemberIds,
      };
      const { hasUnverifiedInitialRecipients: shouldVerifyInitialRecipients } =
        getAiChatParticipantAdditionStatus(requestedParticipants);
      const verifiedThread = shouldVerifyInitialRecipients
        ? await loadAiChatThread(threadId).catch((error) => {
            logError(error);

            return undefined;
          })
        : undefined;
      const writerWorkspaceMemberIds = verifiedThread?.writerWorkspaceMemberIds;
      const { hasUnverifiedInitialRecipients, notAddedLabels } =
        getAiChatParticipantAdditionStatus({
          ...requestedParticipants,
          writerWorkspaceMemberIds,
        });

      if (hasUnverifiedInitialRecipients) {
        enqueueToast({
          status: 'warning',
          children: t`Recipient delivery could not be verified. Check the chat participants.`,
        });
      }

      if (isNonEmptyString(notAddedLabels)) {
        enqueueToast({
          status: 'warning',
          children: t`${notAddedLabels} could not be added to this chat because they can't reply in it.`,
        });
      }
    },
    [enqueueToast, loadAiChatThread],
  );

  return { warnAboutParticipantMentionsNotAdded };
};
