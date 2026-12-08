import { ContextStorePageType, OpenRecordIn } from 'twenty-shared/types';

import { type PanePosition } from '@/pane-page/types/PanePosition';

export const shouldOpenRecordInSecondPane = ({
  openRecordIn,
  isLayoutCustomizationModeEnabled,
  panePosition,
  pageType,
}: {
  openRecordIn: OpenRecordIn;
  isLayoutCustomizationModeEnabled: boolean;
  panePosition: PanePosition;
  pageType: ContextStorePageType | null;
}) =>
  openRecordIn === OpenRecordIn.SPLIT_VIEW &&
  !isLayoutCustomizationModeEnabled &&
  panePosition === 'first' &&
  pageType === ContextStorePageType.Index;
