import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { getRecordIndexIdForWorkspaceSurface } from '@/object-record/record-index/utils/getRecordIndexIdForWorkspaceSurface';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const useRecordIndexIdFromCurrentContextStore = () => {
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );

  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const workspaceSurface = useWorkspaceSurface();

  return {
    objectMetadataItem,
    recordIndexId: getRecordIndexIdForWorkspaceSurface({
      objectNamePlural: objectMetadataItem.namePlural,
      viewId: contextStoreCurrentViewId ?? '',
      workspaceSurface,
    }),
  };
};
