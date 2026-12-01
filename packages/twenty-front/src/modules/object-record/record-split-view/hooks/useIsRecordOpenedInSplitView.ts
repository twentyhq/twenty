import { OpenRecordIn } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useIsRecordOpenedInSplitView = (
  objectNameSingular: string | undefined,
) => {
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const openRecordIn = useResolveOpenRecordIn(objectNameSingular ?? '');

  return (
    isDefined(objectNameSingular) &&
    !isInSidePanel &&
    openRecordIn === OpenRecordIn.SPLIT_VIEW
  );
};
