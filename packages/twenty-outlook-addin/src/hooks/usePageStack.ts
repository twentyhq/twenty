import { useCallback, useState } from 'react';

import { type RecordPageTarget } from '../types/RecordPageTarget';

// Each tab keeps its own history, so switching tabs never loses the page a person was on
export const usePageStack = () => {
  const [pages, setPages] = useState<RecordPageTarget[]>([]);

  const openPage = useCallback((page: RecordPageTarget) => {
    setPages((currentPages) => [...currentPages, page]);
  }, []);

  const goBack = useCallback(() => {
    setPages((currentPages) => currentPages.slice(0, -1));
  }, []);

  const resetPages = useCallback(() => {
    setPages([]);
  }, []);

  return {
    currentPage: pages.at(-1) ?? null,
    openPage,
    goBack,
    resetPages,
  };
};
