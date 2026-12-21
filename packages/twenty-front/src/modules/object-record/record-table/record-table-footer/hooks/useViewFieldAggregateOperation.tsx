import { RecordTableColumnAggregateFooterCellContext } from '@/object-record/record-table/record-table-footer/components/RecordTableColumnAggregateFooterCellContext';
import { viewFieldAggregateOperationState } from '@/object-record/record-table/record-table-footer/states/viewFieldAggregateOperationState';
import { type ExtendedAggregateOperations } from '@/object-record/record-table/types/ExtendedAggregateOperations';
import { convertExtendedAggregateOperationToAggregateOperation } from '@/object-record/utils/convertExtendedAggregateOperationToAggregateOperation';
import { MISSING_RECORD_TABLE_WIDGET_PAGE_LAYOUT_ID } from '@/object-record/record-table-widget/constants/MissingRecordTableWidgetPageLayoutId';
import { RecordTableWidgetContext } from '@/object-record/record-table-widget/contexts/RecordTableWidgetContext';
import { recordTableWidgetViewDraftComponentState } from '@/page-layout/states/recordTableWidgetViewDraftComponentState';
import { constructViewFromRecordTableWidgetViewSnapshot } from '@/page-layout/widgets/record-table/utils/constructViewFromRecordTableWidgetViewSnapshot';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { usePerformViewFieldApiPersist } from '@/views/hooks/internal/usePerformViewFieldApiPersist';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useGetViewPersistTarget } from '@/views/view-draft/hooks/useGetViewPersistTarget';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

export const useViewFieldAggregateOperation = () => {
  const { viewFieldId } = useContext(
    RecordTableColumnAggregateFooterCellContext,
  );
  const { currentView } = useGetCurrentViewOnly();
  const recordTableWidgetContext = useContext(RecordTableWidgetContext);

  const recordTableWidgetViewDraft = useAtomComponentStateValue(
    recordTableWidgetViewDraftComponentState,
    recordTableWidgetContext?.pageLayoutId ??
      MISSING_RECORD_TABLE_WIDGET_PAGE_LAYOUT_ID,
  );

  const draftSnapshot = !isDefined(recordTableWidgetContext)
    ? undefined
    : recordTableWidgetViewDraft[recordTableWidgetContext.widgetId];

  const { getViewPersistTarget } = useGetViewPersistTarget();
  const persistTarget = getViewPersistTarget(currentView?.id);

  const shouldUseRecordTableWidgetDraft =
    persistTarget.target === 'pageLayoutDraft' && isDefined(draftSnapshot);

  const currentViewForAggregateOperation = shouldUseRecordTableWidgetDraft
    ? constructViewFromRecordTableWidgetViewSnapshot(draftSnapshot)
    : currentView;

  const currentViewField = currentViewForAggregateOperation?.viewFields?.find(
    (viewField) => viewField.id === viewFieldId,
  );

  const { performViewFieldApiUpdate } = usePerformViewFieldApiPersist();
  const { setViewDraftFields } = useUpdateViewDraft();

  const updateViewFieldAggregateOperation = async (
    aggregateOperation: ExtendedAggregateOperations | null,
  ) => {
    if (!currentViewField) {
      throw new Error(doNotTranslate('ViewField not found'));
    }

    const aggregateOperationForPersistence =
      aggregateOperation === null
        ? null
        : convertExtendedAggregateOperationToAggregateOperation(
            aggregateOperation,
          );

    if (
      persistTarget.target === 'pageLayoutDraft' &&
      shouldUseRecordTableWidgetDraft
    ) {
      persistTarget.widgetContext.updateViewDraftField(currentViewField.id, {
        aggregateOperation: aggregateOperationForPersistence,
      });
      return;
    }

    if (isDefined(currentView) && persistTarget.target === 'viewDraft') {
      setViewDraftFields({
        viewId: currentView.id,
        viewFields: [
          {
            ...currentViewField,
            aggregateOperation: aggregateOperationForPersistence,
          },
        ],
      });
      return;
    }

    if (persistTarget.target !== 'api') {
      return;
    }

    await performViewFieldApiUpdate([
      {
        input: {
          id: currentViewField.id,
          update: {
            isVisible: currentViewField.isVisible,
            position: currentViewField.position,
            size: currentViewField.size,
            aggregateOperation: aggregateOperationForPersistence,
          },
        },
      },
    ]);
  };

  const viewFieldAggregateOperation = useAtomFamilyStateValue(
    viewFieldAggregateOperationState,
    { viewFieldId: currentViewField?.id ?? '' },
  );

  return {
    updateViewFieldAggregateOperation,
    currentViewFieldAggregateOperation: viewFieldAggregateOperation,
  };
};
