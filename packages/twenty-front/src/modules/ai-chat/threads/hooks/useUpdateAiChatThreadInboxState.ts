import { useApolloClient } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { updateLoadedAiChatThreadParticipantRows } from '@/ai-chat/threads/utils/updateLoadedAiChatThreadParticipantRows';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { applyInboxAction } from 'twenty-shared/ai';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { CustomError, isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import {
  type AiChatThreadVisit,
  aiChatThreadViewVisitFamilyState,
} from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { getInboxThreadActionResultOrThrow } from '@/ai-chat/threads/utils/getInboxThreadActionResultOrThrow';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { closeAiChatThreadWebPushNotifications } from '@/ai-chat/threads/utils/closeAiChatThreadWebPushNotifications';
import {
  AgentChatInboxAction,
  AgentChatInboxActionTarget,
  UpdateAgentChatThreadInboxStateByFilterDocument,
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
  const store = useStore();
  const { enqueueToast } = useToast();

  const updateAiChatThreadInboxState = useCallback(
    async ({
      threadIds,
      filter,
      isSelectAll = false,
      action,
      snoozedUntil,
    }: {
      threadIds: string[];
      filter?: RecordGqlOperationFilter;
      isSelectAll?: boolean;
      action: AgentChatInboxAction;
      snoozedUntil?: Date;
    }) => {
      const now = new Date();
      const optimisticVisit = OPTIMISTIC_VISIT_BY_ACTION[action];
      const isSubscriptionChange =
        action === AgentChatInboxAction.SUBSCRIBE ||
        action === AgentChatInboxAction.UNSUBSCRIBE;
      const optimisticThreadIds =
        isSelectAll && isSubscriptionChange ? [] : threadIds;
      const previousParticipants = store.get(
        aiChatThreadParticipantsState.atom,
      ).rowsByThreadId;

      const visitUpdates = optimisticThreadIds.map((threadId) => {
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

          for (const threadId of optimisticThreadIds) {
            updatedParticipants[threadId] = {
              ...participants[threadId],
              ...applyInboxAction({
                participant: participants[threadId],
                action,
                now,
                threadLastActivityAt: getThreadLastActivityAt(threadId),
                snoozedUntil: snoozedUntil?.toISOString(),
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

      try {
        if (isDefined(filter)) {
          const { data } = await client.mutate({
            mutation: UpdateAgentChatThreadInboxStateByFilterDocument,
            variables: {
              filter,
              action,
              target: AgentChatInboxActionTarget.PERSONAL,
              snoozedUntil: snoozedUntil?.toISOString(),
            },
          });
          const skippedCount = getInboxThreadActionResultOrThrow(data);
          const hasSkippedSubscriptions =
            isSubscriptionChange && skippedCount > 0;

          restoreParticipants(
            hasSkippedSubscriptions ? optimisticThreadIds : [],
          );

          return;
        }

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

        const writtenThreadIds = new Set(
          writtenParticipants.map(({ threadId }) => threadId),
        );

        restoreParticipants(
          threadIds.filter((threadId) => !writtenThreadIds.has(threadId)),
        );
      } catch (error) {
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

        restoreParticipants(optimisticThreadIds);
      }
    },
    [client, enqueueToast, store],
  );

  return { updateAiChatThreadInboxState };
};
