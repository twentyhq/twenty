import { OpenRecordIn } from 'twenty-shared/types';

import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useRecordOpeningDestination = (objectNameSingular: string) => {
  const preferredDestination = useResolveOpenRecordIn(objectNameSingular);
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';

  return {
    openRecordIn: isInSidePanel
      ? OpenRecordIn.SIDE_PANEL
      : preferredDestination,
    isInSidePanel,
  };
};
