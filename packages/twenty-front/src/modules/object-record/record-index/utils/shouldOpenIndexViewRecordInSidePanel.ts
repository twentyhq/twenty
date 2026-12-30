import { ContextStorePageType, OpenRecordIn } from 'twenty-shared/types';

export const shouldOpenIndexViewRecordInSidePanel = ({
  openRecordIn,
  shouldOpenBesideCurrentPage,
  pageType,
}: {
  openRecordIn: OpenRecordIn;
  shouldOpenBesideCurrentPage: boolean;
  pageType: ContextStorePageType | null;
}) => {
  const isRecordIndexPage = pageType === ContextStorePageType.Index;

  return shouldOpenBesideCurrentPage
    ? !isRecordIndexPage
    : openRecordIn === OpenRecordIn.SIDE_PANEL;
};
