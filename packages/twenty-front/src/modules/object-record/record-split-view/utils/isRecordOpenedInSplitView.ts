import { OpenRecordIn } from 'twenty-shared/types';

import { type WorkspaceSurfaceContextValue } from '@/ui/layout/contexts/WorkspaceSurfaceContext';

export const isRecordOpenedInSplitView = ({
  openRecordIn,
  workspaceSurfaceType,
}: {
  openRecordIn: OpenRecordIn;
  workspaceSurfaceType: WorkspaceSurfaceContextValue['type'];
}) =>
  workspaceSurfaceType === 'main' && openRecordIn === OpenRecordIn.SPLIT_VIEW;
