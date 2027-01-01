import { parsePath, type Path } from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';

import { type OpenRecordInWithoutSidePanel } from '@/object-record/record-index/types/OpenRecordInWithoutSidePanel';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const shouldOpenRecordInSecondPane = ({
  openRecordIn,
  isLayoutCustomizationModeEnabled,
  sourcePanePosition,
  sourcePaneLocation,
  destinationPath,
}: {
  openRecordIn: OpenRecordInWithoutSidePanel;
  isLayoutCustomizationModeEnabled: boolean;
  sourcePanePosition: PanePosition;
  sourcePaneLocation: Pick<Path, 'pathname'> | null;
  destinationPath: string;
}) =>
  openRecordIn === OpenRecordIn.SPLIT_VIEW &&
  !isLayoutCustomizationModeEnabled &&
  sourcePanePosition === 'first' &&
  parsePath(destinationPath).pathname !== sourcePaneLocation?.pathname;
