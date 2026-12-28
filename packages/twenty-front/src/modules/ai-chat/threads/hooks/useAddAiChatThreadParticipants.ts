import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { getNewerAiChatThreadParticipants } from '@/ai-chat/threads/utils/getNewerAiChatThreadParticipants';
import { mergeAiChatThreadParticipants } from '@/ai-chat/threads/utils/mergeAiChatThreadParticipants';
import { type AgentChatThreadParticipantFieldsFragment } from '~/generated-metadata/graphql';

export const useAddAiChatThreadParticipants = () => {
  const store = useStore();

  const addAiChatThreadParticipants = useCallback(
    (participants: AgentChatThreadParticipantFieldsFragment[]) => {
      store.set(aiChatThreadParticipantsState.atom, (currentParticipants) => {
        // A load can replay cached rows, which trail a row changed optimistically
        const newerParticipants = getNewerAiChatThreadParticipants({
          heldParticipantsByThreadId: currentParticipants.rowsByThreadId,
          participants,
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
