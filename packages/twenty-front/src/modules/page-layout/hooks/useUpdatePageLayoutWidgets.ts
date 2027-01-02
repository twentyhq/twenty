import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type FlatPageLayoutWidget } from '@/metadata-store/types/FlatPageLayoutWidget';
import { useMutation } from '@apollo/client/react';
import { CrudOperationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  type PageLayoutWidgetVerticalListPosition,
  UpdatePageLayoutWidgetDocument,
} from '~/generated-metadata/graphql';

export type PageLayoutWidgetUpdate = {
  widgetId: string;
  isActive?: boolean;
  position?: Omit<PageLayoutWidgetVerticalListPosition, '__typename'>;
};

export const useUpdatePageLayoutWidgets = () => {
  const [updatePageLayoutWidgetMutation] = useMutation(
    UpdatePageLayoutWidgetDocument,
  );

  const { handleMetadataError } = useMetadataErrorHandler();
  const { updateInDraft, applyChanges } = useUpdateMetadataStoreDraft();

  const updatePageLayoutWidgets = async (
    pageLayoutWidgetUpdates: PageLayoutWidgetUpdate[],
  ): Promise<{ status: 'successful' | 'failed' }> => {
    const pageLayoutWidgetInputByWidgetId = new Map<
      string,
      Omit<PageLayoutWidgetUpdate, 'widgetId'>
    >();

    for (const { widgetId, ...input } of pageLayoutWidgetUpdates) {
      pageLayoutWidgetInputByWidgetId.set(widgetId, {
        ...pageLayoutWidgetInputByWidgetId.get(widgetId),
        ...input,
      });
    }

    try {
      for (const [widgetId, input] of pageLayoutWidgetInputByWidgetId) {
        const response = await updatePageLayoutWidgetMutation({
          variables: { id: widgetId, input },
        });

        const updatedWidget = response.data?.updatePageLayoutWidget;

        if (isDefined(updatedWidget)) {
          updateInDraft('pageLayoutWidgets', [
            {
              id: updatedWidget.id,
              isActive: updatedWidget.isActive,
              position: updatedWidget.position,
            } as FlatPageLayoutWidget,
          ]);
        }
      }

      return { status: 'successful' };
    } catch (error) {
      handleMetadataError(error, {
        primaryMetadataName: 'pageLayoutWidget',
        operationType: CrudOperationType.UPDATE,
      });

      return { status: 'failed' };
    } finally {
      applyChanges();
    }
  };

  return { updatePageLayoutWidgets };
};
