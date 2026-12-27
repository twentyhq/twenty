import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useAddAiChatThreadParticipants } from '@/ai-chat/threads/hooks/useAddAiChatThreadParticipants';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { getAiChatThreadParticipantFromRecord } from '@/ai-chat/threads/utils/getAiChatThreadParticipantFromRecord';
import { mergeLoadedAiChatThread } from '@/ai-chat/threads/utils/mergeLoadedAiChatThread';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';

export const useStoreLoadedAiChatThreads = () => {
  const store = useStore();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();
  const { addAiChatThreadParticipants } = useAddAiChatThreadParticipants();

  const storeLoadedAiChatThreads = useCallback(
    (loadedThreads: LoadedAiChatThread[]) => {
      const currentWorkspaceMemberId = store.get(
        currentWorkspaceMemberState.atom,
      )?.id;
      const threads = loadedThreads.map(
        ({ participants: _participants, ...loadedThread }) =>
          mergeLoadedAiChatThread({
            loadedThread,
            storedThread: store.get(
              aiChatThreadRecordFamilySelector.selectorFamily(loadedThread.id),
            ),
          }),
      );

      upsertRecordsInStore({ partialRecords: threads });
      addAiChatThreadParticipants(
        loadedThreads
          .flatMap(({ participants }) => participants ?? [])
          .filter(
            (participant) =>
              participant.workspaceMemberId === currentWorkspaceMemberId,
          )
          .map(getAiChatThreadParticipantFromRecord),
      );

      return threads;
    },
    [addAiChatThreadParticipants, store, upsertRecordsInStore],
  );

  return { storeLoadedAiChatThreads };
};
