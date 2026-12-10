import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';

export const useRecordIndexIdFromCurrentContextStore = () => {
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const recordIndexIdFromContextStore = useAtomComponentSelectorValue(
    recordIndexIdFromContextStoreComponentSelector,
  );

  const recordIndexId = useWorkspaceSurfaceScopedComponentInstanceId(
    recordIndexIdFromContextStore,
  );

  return {
    objectMetadataItem,
    recordIndexId,
  };
};
