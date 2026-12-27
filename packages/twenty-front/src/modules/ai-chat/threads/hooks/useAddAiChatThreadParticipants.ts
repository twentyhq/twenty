import { isAfter } from 'date-fns';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { mergeAiChatThreadParticipants } from '@/ai-chat/threads/utils/mergeAiChatThreadParticipants';
import { type AgentChatThreadParticipantFieldsFragment } from '~/generated-metadata/graphql';

export const useAddAiChatThreadParticipants = () => {
  const store = useStore();

  const addAiChatThreadParticipants = useCallback(
    (participants: AgentChatThreadParticipantFieldsFragment[]) => {
      store.set(aiChatThreadParticipantsState.atom, (currentParticipants) => {
        // A load can replay cached rows, which trail a row changed optimistically
        const newerParticipants = participants.filter((participant) => {
          const heldParticipant =
            currentParticipants.rowsByThreadId[participant.threadId];

          return (
            !isDefined(heldParticipant?.updatedAt) ||
            isAfter(participant.updatedAt, heldParticipant.updatedAt)
          );
        });

        if (
          currentParticipants.isLoaded &&
          !isNonEmptyArray(newerParticipants)
        ) {
          return currentParticipants;
        }

        return {
          isLoaded: true,
          rowsByThreadId: mergeAiChatThreadParticipants(
            currentParticipants.rowsByThreadId,
            newerParticipants,
          ),
        };
      });
    },
    [store],
  );

  return { addAiChatThreadParticipants };
};
