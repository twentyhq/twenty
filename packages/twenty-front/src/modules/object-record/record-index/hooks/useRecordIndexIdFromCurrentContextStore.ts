import { useContext } from 'react';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { getSplitViewPaneScopedComponentInstanceId } from '@/object-record/record-split-view/utils/getSplitViewPaneScopedComponentInstanceId';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const useRecordIndexIdFromCurrentContextStore = () => {
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );
  const splitViewPane = useContext(SplitViewPaneContext);

  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const baseRecordIndexId = getRecordIndexIdFromObjectNamePluralAndViewId(
    objectMetadataItem.namePlural,
    contextStoreCurrentViewId || '',
  );

  const surfaceScopedRecordIndexId =
    useWorkspaceSurfaceScopedComponentInstanceId(baseRecordIndexId);

  return {
    objectMetadataItem,
    recordIndexId: getSplitViewPaneScopedComponentInstanceId({
      componentInstanceId: surfaceScopedRecordIndexId,
      pane: splitViewPane?.pane,
    }),
  };
};
