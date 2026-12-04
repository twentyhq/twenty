import { recordTableWidgetViewDraftComponentState } from '@/page-layout/states/recordTableWidgetViewDraftComponentState';
import { isWidgetViewAvailableComponentFamilySelector } from '@/page-layout/states/selectors/isWidgetViewAvailableComponentFamilySelector';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { getWidgetConfigurationViewId } from '@/page-layout/utils/getWidgetConfigurationViewId';
import { buildRecordTableWidgetViewSnapshotFromView } from '@/page-layout/widgets/record-table/utils/buildRecordTableWidgetViewSnapshotFromView';
import { cloneRecordTableWidgetViewSnapshot } from '@/page-layout/widgets/record-table/utils/cloneRecordTableWidgetViewSnapshot';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { WidgetType } from '~/generated-metadata/graphql';

type DuplicateRecordTableWidgetParams = {
  sourceWidget: PageLayoutWidget;
  newWidgetId: string;
};

type DuplicateRecordTableWidgetResult = {
  newViewId: string;
};

export const useDuplicateRecordTableWidgetForPageLayout = ({
  pageLayoutId,
}: {
  pageLayoutId: string;
}) => {
  const store = useStore();

  const recordTableWidgetViewDraftState = useAtomComponentStateCallbackState(
    recordTableWidgetViewDraftComponentState,
    pageLayoutId,
  );

  const duplicateRecordTableWidget = useCallback(
    ({
      sourceWidget,
      newWidgetId,
    }: DuplicateRecordTableWidgetParams): DuplicateRecordTableWidgetResult | null => {
      if (sourceWidget.type !== WidgetType.RECORD_TABLE) {
        return null;
      }

      const sourceViewId = getWidgetConfigurationViewId(
        sourceWidget.configuration,
      );

      if (!isDefined(sourceViewId)) {
        return null;
      }

      let snapshotToClone = store.get(recordTableWidgetViewDraftState)[
        sourceWidget.id
      ];

      if (snapshotToClone?.view.id === sourceViewId) {
        const isSourceViewAvailable = store.get(
          isWidgetViewAvailableComponentFamilySelector.selectorFamily({
            instanceId: pageLayoutId,
            familyKey: {
              widgetId: sourceWidget.id,
              widgetType: sourceWidget.type,
              viewId: sourceViewId,
              isInEditMode: true,
            },
          }),
        );

        if (!isSourceViewAvailable) {
          return null;
        }
      } else {
        const sourceView = store.get(
          viewFromViewIdFamilySelector.selectorFamily({ viewId: sourceViewId }),
        );

        if (!isDefined(sourceView)) {
          return null;
        }

        snapshotToClone =
          buildRecordTableWidgetViewSnapshotFromView(sourceView);
      }

      const clonedSnapshot =
        cloneRecordTableWidgetViewSnapshot(snapshotToClone);

      store.set(recordTableWidgetViewDraftState, (previousDraft) => ({
        ...previousDraft,
        [newWidgetId]: clonedSnapshot,
      }));

      return { newViewId: clonedSnapshot.view.id };
    },
    [pageLayoutId, recordTableWidgetViewDraftState, store],
  );

  return { duplicateRecordTableWidget };
};
