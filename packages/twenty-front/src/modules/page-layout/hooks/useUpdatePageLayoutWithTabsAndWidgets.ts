import { useMutation } from '@apollo/client/react';
import {
  type UpdatePageLayoutWithTabsInput,
  UpdatePageLayoutWithTabsAndWidgetsDocument,
} from '~/generated-metadata/graphql';

import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { type MetadataRequestResult } from '@/object-metadata/types/MetadataRequestResult';
import { CrudOperationType } from 'twenty-shared/types';

export const useUpdatePageLayoutWithTabsAndWidgets = () => {
  const [updatePageLayoutWithTabsAndWidgetsMutation] = useMutation(
    UpdatePageLayoutWithTabsAndWidgetsDocument,
  );

  const { handleMetadataError } = useMetadataErrorHandler();

  const updatePageLayoutWithTabsAndWidgets = async (
    id: string,
    input: UpdatePageLayoutWithTabsInput,
  ): Promise<
    MetadataRequestResult<
      Awaited<ReturnType<typeof updatePageLayoutWithTabsAndWidgetsMutation>>
    >
  > => {
    try {
      const updatedPageLayout =
        await updatePageLayoutWithTabsAndWidgetsMutation({
          variables: {
            id,
            input,
          },
        });

      return {
        status: 'successful',
        response: updatedPageLayout,
      };
    } catch (error) {
      handleMetadataError(error, {
        primaryMetadataName: 'pageLayout',
        operationType: CrudOperationType.UPDATE,
      });

      return {
        status: 'failed',
        error,
      };
    }
  };

  return {
    updatePageLayoutWithTabsAndWidgets,
  };
};
