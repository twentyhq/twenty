import { useCallback, useState } from 'react';

import { type RecordPageTarget } from '../types/RecordPageTarget';

export const usePageStack = () => {
  const [pages, setPages] = useState<RecordPageTarget[]>([]);

  const openPage = useCallback((page: RecordPageTarget) => {
    setPages((currentPages) => {
      const currentPage = currentPages.at(-1);

      return currentPage?.objectName === page.objectName &&
        currentPage.recordId === page.recordId
        ? currentPages
        : [...currentPages, page];
    });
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
