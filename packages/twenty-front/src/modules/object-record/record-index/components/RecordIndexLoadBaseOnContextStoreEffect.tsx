import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useIsRecordIndexRestoredFromSplitView } from '@/object-record/record-index/hooks/useIsRecordIndexRestoredFromSplitView';
import { useApplyQueryParamsToRecordIndexStates } from '@/object-record/record-index/hooks/useApplyQueryParamsToRecordIndexStates';
import { useLoadRecordIndexStates } from '@/object-record/record-index/hooks/useLoadRecordIndexStates';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { recordIndexIdKeptOnRemountState } from '@/views/view-settings/states/recordIndexIdKeptOnRemountState';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useEffect, useState } from 'react';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const RecordIndexLoadBaseOnContextStoreEffect = () => {
  const { loadRecordIndexStates, loadRecordIndexDisplayStates } =
    useLoadRecordIndexStates();
  const { hasRecordIndexQueryParams, applyQueryParamsToRecordIndexStates } =
    useApplyQueryParamsToRecordIndexStates();
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );

  const { recordIndexId } = useRecordIndexContextOrThrow();
  const recordIndexIdKeptOnRemount = useAtomStateValue(
    recordIndexIdKeptOnRemountState,
  );
  const isRestoredFromSplitView = useIsRecordIndexRestoredFromSplitView();
  const isAlreadyLoadedOnMount =
    isRestoredFromSplitView || recordIndexIdKeptOnRemount === recordIndexId;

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
    isAlreadyLoadedOnMount ? currentViewLoadKey : undefined,
  );

  const [loadedViewFiltersKey, setLoadedViewFiltersKey] = useState(
    isAlreadyLoadedOnMount ? currentViewFiltersLoadKey : undefined,
  );

  const isAllViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_ALL_VIEWS_ENABLED,
  );

  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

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
