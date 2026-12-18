import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { useAddAiChatThreadParticipants } from '@/ai-chat/threads/hooks/useAddAiChatThreadParticipants';
import { useCaptureInboxSession } from '@/inbox/hooks/useCaptureInboxSession';
import { useFetchAiChatThreadsPage } from '@/ai-chat/threads/hooks/useFetchAiChatThreadsPage';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { inboxThreadListFamilyState } from '@/inbox/states/inboxThreadListFamilyState';
import { inboxThreadListLoadCountFamilyState } from '@/inbox/states/inboxThreadListLoadCountFamilyState';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type InboxThreadListSource } from '@/inbox/types/InboxThreadListSource';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getInboxThreadListSourceKey } from '@/inbox/utils/getInboxThreadListSourceKey';
import { mergeLoadedAiChatThread } from '@/ai-chat/threads/utils/mergeLoadedAiChatThread';
import { mergeInboxThreadListIds } from '@/inbox/utils/mergeInboxThreadListIds';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';

export const useLoadInboxThreadList = () => {
  const store = useStore();
  const { fetchAiChatThreadsPage } = useFetchAiChatThreadsPage();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();
  const { addAiChatThreadParticipants } = useAddAiChatThreadParticipants();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();
  const { captureInboxSession } = useCaptureInboxSession();

  const loadInboxThreadList = useCallback(
    async ({
      source,
      mode,
    }: {
      source: InboxThreadListSource;
      mode: 'refresh' | 'fetch-more';
    }): Promise<AiChatThreadRecord[] | undefined> => {
      const sourceKey = getInboxThreadListSourceKey(source);
      const listAtom = inboxThreadListFamilyState.atomFamily(sourceKey);
      const loadCountAtom =
        inboxThreadListLoadCountFamilyState.atomFamily(sourceKey);
      const listBeforeRequest = store.get(listAtom);
      const isFetchMore = mode === 'fetch-more';

      if (isFetchMore && !listBeforeRequest?.hasNextPage) {
        return undefined;
      }

      const { isSameSession } = captureInboxSession();
      const loadCount = store.get(loadCountAtom) + (isFetchMore ? 0 : 1);

      store.set(loadCountAtom, loadCount);

      const page = await fetchAiChatThreadsPage({
        lastCursor: isFetchMore ? (listBeforeRequest?.endCursor ?? null) : null,
      });

      if (!isDefined(page) || !isSameSession()) {
        return undefined;
      }

      const threadIds = page.threads.map(({ id }) => id);
      const selectedThreadId = getCurrentAiChatPageThreadId(store);

      await refreshAiChatThreadPermissions([
        ...threadIds,
        ...(isDefined(selectedThreadId) && isValidUuid(selectedThreadId)
          ? [selectedThreadId]
          : []),
      ]);

      const currentList = store.get(listAtom);

      if (
        !isSameSession() ||
        store.get(loadCountAtom) !== loadCount ||
        (isFetchMore && currentList?.endCursor !== listBeforeRequest?.endCursor)
      ) {
        return undefined;
      }

      upsertRecordsInStore({
        partialRecords: page.threads.map((loadedThread) =>
          mergeLoadedAiChatThread({
            loadedThread,
            storedThread: store.get(
              aiChatThreadRecordFamilySelector.selectorFamily(loadedThread.id),
            ),
          }),
        ),
      });
      addAiChatThreadParticipants(page.participants);

      store.set(listAtom, {
        threadIds: mergeInboxThreadListIds({
          mode,
          threadIdsBeforeRequest: listBeforeRequest?.threadIds ?? [],
          currentThreadIds: currentList?.threadIds ?? [],
          pageThreadIds: threadIds,
        }),
        hasNextPage: page.hasNextPage,
        endCursor: page.endCursor,
        lastLoadedActivityAt: page.threads.at(-1)?.lastActivityAt ?? null,
      });

      return page.threads;
    },
    [
      addAiChatThreadParticipants,
      captureInboxSession,
      fetchAiChatThreadsPage,
      refreshAiChatThreadPermissions,
      store,
      upsertRecordsInStore,
    ],
  );

  return { loadInboxThreadList };
};
