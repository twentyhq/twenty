import { useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type InboxThread } from '../types/InboxThread';
import { type InboxThreadsPage } from '../types/InboxThreadsPage';
import { getErrorMessage } from '../utils/getErrorMessage';
import { useAsyncData } from './useAsyncData';

export const usePagedThreads = <TThread extends InboxThread>({
  key,
  loadPage,
}: {
  key: string;
  loadPage: (after: string | null) => Promise<InboxThreadsPage<TThread>>;
}) => {
  const [morePages, setMorePages] = useState<{
    key: string;
    pages: InboxThreadsPage<TThread>[];
  }>({ key, pages: [] });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreErrorMessage, setLoadMoreErrorMessage] = useState<
    string | null
  >(null);
  const keyRef = useRef(key);

  keyRef.current = key;

  const firstPage = useAsyncData({ key, load: () => loadPage(null) });
  const currentMorePages = morePages.key === key ? morePages.pages : [];
  const loadedPages =
    firstPage?.status === 'loaded' ? [firstPage.data, ...currentMorePages] : [];
  const lastPage = loadedPages.at(-1);

  const loadMore = async () => {
    if (!isDefined(lastPage?.endCursor)) {
      return;
    }

    const requestKey = key;

    setIsLoadingMore(true);
    setLoadMoreErrorMessage(null);

    try {
      const page = await loadPage(lastPage.endCursor);

      // A page for a list the person has since left is dropped
      if (requestKey === keyRef.current) {
        setMorePages((current) => ({
          key: requestKey,
          pages: current.key === requestKey ? [...current.pages, page] : [page],
        }));
      }
    } catch (error) {
      if (requestKey === keyRef.current) {
        setLoadMoreErrorMessage(getErrorMessage(error));
      }
    }

    setIsLoadingMore(false);
  };

  const threads: TThread[] = loadedPages.flatMap((page) => page.threads);

  return {
    firstPage,
    threads,
    hasNextPage: lastPage?.hasNextPage ?? false,
    isLoadingMore,
    loadMore,
    loadMoreErrorMessage,
  };
};
