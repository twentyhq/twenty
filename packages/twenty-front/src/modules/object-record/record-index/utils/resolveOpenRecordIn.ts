import { ObjectOpenRecordIn, OpenRecordIn } from 'twenty-shared/types';

type ResolveOpenRecordInArgs = {
  objectOpenRecordIn?: ObjectOpenRecordIn;
  openRecordInPreference: OpenRecordIn;
  isMobile: boolean;
  shouldOpenBesideCurrentPage?: boolean;
};

const getRequestedOpenRecordIn = ({
  objectOpenRecordIn = ObjectOpenRecordIn.USER_CHOICE,
  openRecordInPreference,
  shouldOpenBesideCurrentPage = false,
}: Omit<ResolveOpenRecordInArgs, 'isMobile'>): OpenRecordIn => {
  if (shouldOpenBesideCurrentPage) {
    return objectOpenRecordIn === ObjectOpenRecordIn.RECORD_PAGE
      ? OpenRecordIn.RECORD_PAGE
      : OpenRecordIn.SPLIT_VIEW;
  }

  switch (objectOpenRecordIn) {
    case ObjectOpenRecordIn.USER_CHOICE:
      return openRecordInPreference;
    case ObjectOpenRecordIn.SIDE_PANEL:
      return OpenRecordIn.SIDE_PANEL;
    case ObjectOpenRecordIn.RECORD_PAGE:
      return OpenRecordIn.RECORD_PAGE;
    case ObjectOpenRecordIn.SPLIT_VIEW:
      return OpenRecordIn.SPLIT_VIEW;
  }
};

export const resolveOpenRecordIn = ({
  objectOpenRecordIn,
  openRecordInPreference,
  isMobile,
  shouldOpenBesideCurrentPage,
}: ResolveOpenRecordInArgs): OpenRecordIn =>
  isMobile
    ? OpenRecordIn.RECORD_PAGE
    : getRequestedOpenRecordIn({
        objectOpenRecordIn,
        openRecordInPreference,
        shouldOpenBesideCurrentPage,
      });
