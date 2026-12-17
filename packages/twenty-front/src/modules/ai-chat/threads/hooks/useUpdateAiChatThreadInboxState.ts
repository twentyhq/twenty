import { useApolloClient } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { updateLoadedAiChatThreadParticipantRows } from '@/ai-chat/threads/utils/updateLoadedAiChatThreadParticipantRows';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { applyInboxAction } from 'twenty-shared/ai';
import { CustomError, isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { v4 } from 'uuid';

import { updateCachedInboxThreadParticipant } from '@/ai-chat/threads/utils/updateCachedInboxThreadParticipant';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import {
  type AiChatThreadVisit,
  aiChatThreadViewVisitFamilyState,
} from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { closeAiChatThreadWebPushNotifications } from '@/ai-chat/threads/utils/closeAiChatThreadWebPushNotifications';
import {
  AgentChatInboxAction,
  type AgentChatThreadParticipantFieldsFragment,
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
      const snoozedUntilIso = snoozedUntil?.toISOString();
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
      const getThreadLastActivityAt = (threadId: string) =>
        store.get(aiChatThreadRecordFamilySelector.selectorFamily(threadId))
          ?.lastActivityAt ?? null;

      if (
        action === AgentChatInboxAction.READ ||
        action === AgentChatInboxAction.ARCHIVE
      ) {
        closeAiChatThreadWebPushNotifications(threadIds).catch(logError);
      }

      store.set(
        aiChatThreadParticipantsState.atom,
        updateLoadedAiChatThreadParticipantRows((participants) => {
          const updatedParticipants = { ...participants };

          for (const threadId of threadIds) {
            updatedParticipants[threadId] = {
              ...participants[threadId],
              ...applyInboxAction({
                participant: participants[threadId],
                action,
                now,
                threadLastActivityAt: getThreadLastActivityAt(threadId),
                snoozedUntil: snoozedUntilIso,
              }),
              threadId,
            };
          }

          return updatedParticipants;
        }),
      );
      const optimisticParticipants = store.get(
        aiChatThreadParticipantsState.atom,
      ).rowsByThreadId;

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

      const workspaceMemberId = store.get(currentWorkspaceMemberState.atom)?.id;
      const optimisticId = v4();

      const updateParticipantCache = (
        writtenParticipants?: AgentChatThreadParticipantFieldsFragment[],
      ) => {
        if (!isDefined(workspaceMemberId)) {
          return;
        }

        const changes =
          writtenParticipants ??
          threadIds.map((threadId) => ({
            threadId,
            action,
            now,
            snoozedUntil: snoozedUntilIso,
          }));

        cache.batch({
          optimistic: isDefined(writtenParticipants) ? false : optimisticId,
          removeOptimistic: isDefined(writtenParticipants)
            ? optimisticId
            : undefined,
          update: (cache) => {
            for (const change of changes) {
              updateCachedInboxThreadParticipant({
                cache,
                workspaceMemberId,
                change,
              });
            }
          },
        });
      };

      try {
        updateParticipantCache();
        const { data } = await client.mutate({
          mutation: UpdateAgentChatThreadInboxStateDocument,
          variables: {
            threadIds,
            action,
            snoozedUntil: snoozedUntilIso,
          },
        });
        const writtenParticipants = data?.updateAgentChatThreadInboxState;

        if (!isDefined(writtenParticipants)) {
          throw new CustomError(t`Could not confirm the inbox update.`);
        }

        updateParticipantCache(writtenParticipants);

        const writtenThreadIds = new Set(
          writtenParticipants.map(({ threadId }) => threadId),
        );

        restoreParticipants(
          threadIds.filter((threadId) => !writtenThreadIds.has(threadId)),
        );
      } catch (error) {
        cache.removeOptimistic(optimisticId);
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
    [cache, client, enqueueToast, store],
  );

  return { updateAiChatThreadInboxState };
};
