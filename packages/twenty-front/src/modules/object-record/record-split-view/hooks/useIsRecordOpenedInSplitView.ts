import { isDefined } from 'twenty-shared/utils';

import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { isRecordOpenedInSplitView } from '@/object-record/record-split-view/utils/isRecordOpenedInSplitView';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useIsRecordOpenedInSplitView = (
  objectNameSingular: string | undefined,
) => {
  const workspaceSurface = useWorkspaceSurface();
  const openRecordIn = useResolveOpenRecordIn(objectNameSingular ?? '');

  return (
    isDefined(objectNameSingular) &&
    isRecordOpenedInSplitView({
      openRecordIn,
      workspaceSurfaceType: workspaceSurface.type,
    })
  );
};
