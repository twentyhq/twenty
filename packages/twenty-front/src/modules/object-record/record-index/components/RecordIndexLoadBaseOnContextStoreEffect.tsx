import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useIsRecordIndexRestoredFromSplitView } from '@/object-record/record-index/hooks/useIsRecordIndexRestoredFromSplitView';
import { useApplyQueryParamsToRecordIndexStates } from '@/object-record/record-index/hooks/useApplyQueryParamsToRecordIndexStates';
import { useLoadRecordIndexStates } from '@/object-record/record-index/hooks/useLoadRecordIndexStates';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { useEffect, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const RecordIndexLoadBaseOnContextStoreEffect = () => {
  const { loadRecordIndexStates } = useLoadRecordIndexStates();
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

  const [loadedViewKey, setLoadedViewKey] = useState(
    isRestoredFromSplitView ? currentViewLoadKey : undefined,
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
      loadRecordIndexStates(view, objectMetadataItem);
      setLoadedViewKey(currentViewLoadKey);
    }

    // URL params override the view, so they must be applied after it in the same pass
    applyQueryParamsToRecordIndexStates(objectMetadataItem.id);
  }, [
    applyQueryParamsToRecordIndexStates,
    currentViewLoadKey,
    hasRecordIndexQueryParams,
    loadRecordIndexStates,
    loadedViewKey,
    objectMetadataItem,
    view,
  ]);

  return <></>;
};
