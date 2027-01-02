import { useMutation } from '@apollo/client/react';
import { useCallback } from 'react';
import { CrudOperationType } from 'twenty-shared/types';
import { ResetPageLayoutWidgetToDefaultDocument } from '~/generated-metadata/graphql';

import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useRefreshPageLayoutAfterReset } from '@/page-layout/hooks/useRefreshPageLayoutAfterReset';

export const useResetPageLayoutWidgetToDefault = (
  pageLayoutIdFromProps: string,
) => {
  const [resetMutation] = useMutation(ResetPageLayoutWidgetToDefaultDocument);
  const { handleMetadataError } = useMetadataErrorHandler();
  const { refreshPageLayoutAfterReset } = useRefreshPageLayoutAfterReset(
    pageLayoutIdFromProps,
  );

  const resetPageLayoutWidgetToDefault = useCallback(
    async (widgetId: string) => {
      try {
        await resetMutation({ variables: { id: widgetId } });
        await refreshPageLayoutAfterReset();
      } catch (error) {
        handleMetadataError(error, {
          primaryMetadataName: 'pageLayoutWidget',
          operationType: CrudOperationType.UPDATE,
        });
      }
    },
    [resetMutation, refreshPageLayoutAfterReset, handleMetadataError],
  );

  return { resetPageLayoutWidgetToDefault };
};
