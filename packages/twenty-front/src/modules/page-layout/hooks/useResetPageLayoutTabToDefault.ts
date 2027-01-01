import { useMutation } from '@apollo/client/react';
import { useCallback } from 'react';
import { CrudOperationType } from 'twenty-shared/types';

import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { RESET_PAGE_LAYOUT_TAB_TO_DEFAULT } from '@/page-layout/graphql/mutations/resetPageLayoutTabToDefault';
import { useRefreshPageLayoutAfterReset } from '@/page-layout/hooks/useRefreshPageLayoutAfterReset';

export const useResetPageLayoutTabToDefault = (
  pageLayoutIdFromProps: string,
) => {
  const [resetMutation] = useMutation(RESET_PAGE_LAYOUT_TAB_TO_DEFAULT);
  const { handleMetadataError } = useMetadataErrorHandler();
  const { refreshPageLayoutAfterReset } = useRefreshPageLayoutAfterReset(
    pageLayoutIdFromProps,
  );

  const resetPageLayoutTabToDefault = useCallback(
    async (tabId: string) => {
      try {
        await resetMutation({ variables: { id: tabId } });
        await refreshPageLayoutAfterReset();
      } catch (error) {
        handleMetadataError(error, {
          primaryMetadataName: 'pageLayoutTab',
          operationType: CrudOperationType.UPDATE,
        });
      }
    },
    [resetMutation, refreshPageLayoutAfterReset, handleMetadataError],
  );

  return { resetPageLayoutTabToDefault };
};
