import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { getInboxPath } from '@/ai-chat/utils/getInboxPath';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useInboxPath = () => {
  const shouldUseInboxRecordRoutes = useAtomStateValue(
    shouldUseInboxRecordRoutesSelector,
  );
  const [searchParams] = useSearchParams();
  const viewId = searchParams.get('viewId');

  const getInboxThreadPath = useCallback(
    (threadId: string | null) =>
      getInboxPath({ threadId, shouldUseInboxRecordRoutes, viewId }),
    [shouldUseInboxRecordRoutes, viewId],
  );

  return { getInboxThreadPath };
};
