import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { getPanePageRecordIndexId } from '@/object-record/record-index/utils/getPanePageRecordIndexId';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useRecordIndexIdFromCurrentContextStore = () => {
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );

  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const contextStoreInstanceId = useContextStoreInstanceId();

  const contextStoreEntryIdByInstanceId = useAtomFamilyStateValue(
    contextStoreEntryIdByInstanceIdFamilyState,
    contextStoreInstanceId,
  );

  const baseRecordIndexId = getPanePageRecordIndexId({
    objectNamePlural: objectMetadataItem.namePlural,
    viewId: contextStoreCurrentViewId || '',
    panePageId: contextStoreEntryIdByInstanceId,
  });

  const recordIndexId =
    useWorkspaceSurfaceScopedComponentInstanceId(baseRecordIndexId);

  return {
    objectMetadataItem,
    recordIndexId,
  };
};
