import { useApolloClient } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { isBefore } from 'date-fns';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { applyInboxAction } from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { CustomError, isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import {
  type AiChatThreadVisit,
  aiChatThreadViewVisitFamilyState,
} from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { closeAiChatThreadWebPushNotifications } from '@/ai-chat/threads/utils/closeAiChatThreadWebPushNotifications';
import { getAiChatThreadParticipantFromRecord } from '@/ai-chat/threads/utils/getAiChatThreadParticipantFromRecord';
import { startAiChatThreadInboxCacheUpdate } from '@/ai-chat/threads/utils/startAiChatThreadInboxCacheUpdate';
import { updateLoadedAiChatThreadParticipantRows } from '@/ai-chat/threads/utils/updateLoadedAiChatThreadParticipantRows';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import {
  AgentChatInboxAction,
  UpdateAgentChatThreadInboxStateDocument,
} from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

const OPTIMISTIC_VISIT_BY_ACTION: Partial<
  Record<AgentChatInboxAction, Partial<AiChatThreadVisit>>
> = {
  [AgentChatInboxAction.READ]: { isKeptUnread: false },
  [AgentChatInboxAction.UNREAD]: {
    isKeptUnread: true,
    isUnread: true,
    lastReadAt: null,
  },
};

export const useUpdateAiChatThreadInboxState = () => {
  const client = useApolloClient();
  const { cache } = useApolloCoreClient();
  const { objectMetadataItems } = useObjectMetadataItems();
  const store = useStore();
  const { enqueueToast } = useToast();

  const updateAiChatThreadInboxState = useCallback(
    async ({
      threadIds,
      action,
      snoozedUntil,
    }: {
      threadIds: string[];
      action: AgentChatInboxAction;
      snoozedUntil?: Date;
    }) => {
      const now = new Date();
      const optimisticVisit = OPTIMISTIC_VISIT_BY_ACTION[action];
      const previousParticipants = store.get(
        aiChatThreadParticipantsState.atom,
      ).rowsByThreadId;

      const visitUpdates = threadIds.map((threadId) => {
        const visitAtom = aiChatThreadViewVisitFamilyState.atomFamily({
          threadId,
        });
        const previousVisit = store.get(visitAtom);

        if (isDefined(optimisticVisit) && isDefined(previousVisit)) {
          store.set(visitAtom, { ...previousVisit, ...optimisticVisit });
        }

        return {
          visitAtom,
          previousVisit,
          optimisticVisitState: store.get(visitAtom),
        };
      });
      const getThread = (threadId: string) =>
        store.get(aiChatThreadRecordFamilySelector.selectorFamily(threadId));

      if (
        action === AgentChatInboxAction.READ ||
        action === AgentChatInboxAction.ARCHIVE
      ) {
        closeAiChatThreadWebPushNotifications(threadIds).catch(logError);
      }

      const workspaceMemberId = store.get(currentWorkspaceMemberState.atom)?.id;
      const optimisticParticipants: typeof previousParticipants = {};

      for (const threadId of threadIds) {
        const thread = getThread(threadId);
        const previousParticipant = previousParticipants[threadId];
        const listParticipants: ObjectRecord[] | undefined =
          thread?.participants;
        const listParticipant =
          isDefined(workspaceMemberId) && isNonEmptyArray(listParticipants)
            ? listParticipants.find(
                (row) => row.workspaceMemberId === workspaceMemberId,
              )
            : undefined;
        const shouldUseListParticipant =
          isDefined(listParticipant) &&
          (!isDefined(previousParticipant?.id) ||
            isBefore(previousParticipant.updatedAt, listParticipant.updatedAt));
        const participant = shouldUseListParticipant
          ? getAiChatThreadParticipantFromRecord(listParticipant)
          : previousParticipant;

        optimisticParticipants[threadId] = {
          ...participant,
          ...applyInboxAction({
            participant,
            action,
            now,
            threadLastActivityAt: thread?.lastActivityAt,
            snoozedUntil: snoozedUntil?.toISOString(),
          }),
          threadId,
        };
      }

      store.set(
        aiChatThreadParticipantsState.atom,
        updateLoadedAiChatThreadParticipantRows((participants) => ({
          ...participants,
          ...optimisticParticipants,
        })),
      );

      const restoreParticipants = (threadIdsToRestore: string[]) => {
        if (!isNonEmptyArray(threadIdsToRestore)) {
          return;
        }

        store.set(
          aiChatThreadParticipantsState.atom,
          updateLoadedAiChatThreadParticipantRows((participants) => {
            const restoredParticipants = { ...participants };

            for (const threadId of threadIdsToRestore) {
              if (participants[threadId] !== optimisticParticipants[threadId]) {
                continue;
              }

              const previousParticipant = previousParticipants[threadId];

              if (isDefined(previousParticipant)) {
                restoredParticipants[threadId] = previousParticipant;
              } else {
                delete restoredParticipants[threadId];
              }
            }

            return restoredParticipants;
          }),
        );
      };

      const cacheUpdate = startAiChatThreadInboxCacheUpdate({
        cache,
        objectMetadataItems,
        objectNameSingular: StandardObjectNameSingular.InboxThreadParticipant,
        updates: Object.values(optimisticParticipants).filter(({ id }) =>
          isDefined(id),
        ),
      });

      try {
        const { data } = await client.mutate({
          mutation: UpdateAgentChatThreadInboxStateDocument,
          variables: {
            threadIds,
            action,
            snoozedUntil: snoozedUntil?.toISOString(),
          },
        });
        const writtenParticipants = data?.updateAgentChatThreadInboxState;

        if (!isDefined(writtenParticipants)) {
          throw new CustomError(t`Could not confirm the inbox update.`);
        }

        cacheUpdate.commit(writtenParticipants);

        const writtenThreadIds = new Set(
          writtenParticipants.map(({ threadId }) => threadId),
        );

        restoreParticipants(
          threadIds.filter((threadId) => !writtenThreadIds.has(threadId)),
        );
      } catch (error) {
        cacheUpdate.rollback();
        enqueueToast(getToastOptionsFromError({ error }));

        for (const {
          visitAtom,
          previousVisit,
          optimisticVisitState,
        } of visitUpdates) {
          store.set(visitAtom, (visit) =>
            visit === optimisticVisitState ? previousVisit : visit,
          );
        }

        restoreParticipants(threadIds);
      }
    },
    [cache, client, enqueueToast, objectMetadataItems, store],
  );

  return { updateAiChatThreadInboxState };
};
