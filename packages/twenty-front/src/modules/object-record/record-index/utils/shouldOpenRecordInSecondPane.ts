import { ContextStorePageType, OpenRecordIn } from 'twenty-shared/types';

export const shouldOpenRecordInSecondPane = ({
  openRecordIn,
  isLayoutCustomizationModeEnabled,
  isInSplitView,
  pageType,
}: {
  openRecordIn: OpenRecordIn;
  isLayoutCustomizationModeEnabled: boolean;
  isInSplitView: boolean;
  pageType: ContextStorePageType | null;
}) =>
  openRecordIn === OpenRecordIn.SPLIT_VIEW &&
  !isLayoutCustomizationModeEnabled &&
  !isInSplitView &&
  (pageType === ContextStorePageType.Index ||
    pageType === ContextStorePageType.Record);
