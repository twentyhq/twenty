import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useIsRecordIndexRestoredFromSplitView } from '@/object-record/record-index/hooks/useIsRecordIndexRestoredFromSplitView';
import { useApplyQueryParamsToRecordIndexStates } from '@/object-record/record-index/hooks/useApplyQueryParamsToRecordIndexStates';
import { useLoadRecordIndexStates } from '@/object-record/record-index/hooks/useLoadRecordIndexStates';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { useEffect, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const RecordIndexLoadBaseOnContextStoreEffect = () => {
  const { loadRecordIndexStates, loadRecordIndexDisplayStates } =
    useLoadRecordIndexStates();
  const { hasRecordIndexQueryParams, applyQueryParamsToRecordIndexStates } =
    useApplyQueryParamsToRecordIndexStates();
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );

  const isRestoredFromSplitView = useIsRecordIndexRestoredFromSplitView();

  const view = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: contextStoreCurrentViewId ?? '',
  });

  const viewGroupsSignature = (view?.viewGroups ?? [])
    .map((viewGroup) => viewGroup.id)
    .sort()
    .join(',');

  const hasViewFields = isNonEmptyArray(view?.viewFields);

  const currentViewLoadKey = isDefined(contextStoreCurrentViewId)
    ? `${contextStoreCurrentViewId}-${viewGroupsSignature}-${hasViewFields}`
    : undefined;

  const currentViewFiltersLoadKey = `${contextStoreCurrentViewId}-${hasViewFields}`;

  const [loadedViewKey, setLoadedViewKey] = useState(
    isRestoredFromSplitView ? currentViewLoadKey : undefined,
  );

  const [loadedViewFiltersKey, setLoadedViewFiltersKey] = useState(
    isRestoredFromSplitView ? currentViewFiltersLoadKey : undefined,
  );

  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const isAllViewsEnabled = useIsAllViewsEnabled(
    objectMetadataItem.nameSingular,
  );

  useEffect(() => {
    const isCurrentViewLoaded =
      isDefined(currentViewLoadKey) && loadedViewKey === currentViewLoadKey;

    if (isCurrentViewLoaded && !hasRecordIndexQueryParams) {
      return;
    }

    if (!isDefined(objectMetadataItem) || !isDefined(view)) {
      return;
    }

    if (!isCurrentViewLoaded) {
      // New groups of the same view must not reset its unsaved filters and sorts
      if (
        isAllViewsEnabled &&
        loadedViewFiltersKey === currentViewFiltersLoadKey
      ) {
        loadRecordIndexDisplayStates(view, objectMetadataItem);
      } else {
        loadRecordIndexStates(view, objectMetadataItem);
      }

      setLoadedViewKey(currentViewLoadKey);
      setLoadedViewFiltersKey(currentViewFiltersLoadKey);
    }

    // URL params override the view, so they must be applied after it in the same pass
    applyQueryParamsToRecordIndexStates(objectMetadataItem.id);
  }, [
    applyQueryParamsToRecordIndexStates,
    currentViewFiltersLoadKey,
    currentViewLoadKey,
    hasRecordIndexQueryParams,
    isAllViewsEnabled,
    loadRecordIndexDisplayStates,
    loadRecordIndexStates,
    loadedViewFiltersKey,
    loadedViewKey,
    objectMetadataItem,
    view,
  ]);

  return <></>;
};
