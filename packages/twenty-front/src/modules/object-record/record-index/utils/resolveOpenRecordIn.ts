import { type ResolvedOpenRecordIn } from '@/object-record/record-index/types/ResolvedOpenRecordIn';
import { ObjectOpenRecordIn, OpenRecordIn } from 'twenty-shared/types';

type ResolveOpenRecordInArgs = {
  objectOpenRecordIn: ObjectOpenRecordIn;
  openRecordInPreference: OpenRecordIn;
  isMobile: boolean;
};

export const resolveOpenRecordIn = ({
  objectOpenRecordIn,
  openRecordInPreference,
  isMobile,
}: ResolveOpenRecordInArgs): ResolvedOpenRecordIn => {
  if (isMobile) {
    return ObjectOpenRecordIn.RECORD_PAGE;
  }

  if (objectOpenRecordIn !== ObjectOpenRecordIn.USER_CHOICE) {
    return objectOpenRecordIn;
  }

  return openRecordInPreference === OpenRecordIn.SIDE_PANEL
    ? ObjectOpenRecordIn.SIDE_PANEL
    : ObjectOpenRecordIn.RECORD_PAGE;
};
