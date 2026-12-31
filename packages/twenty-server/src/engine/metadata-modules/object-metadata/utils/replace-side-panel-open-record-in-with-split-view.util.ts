import { ObjectOpenRecordIn } from 'twenty-shared/types';

export const replaceSidePanelOpenRecordInWithSplitView = (
  openRecordIn: ObjectOpenRecordIn,
): ObjectOpenRecordIn =>
  openRecordIn === ObjectOpenRecordIn.SIDE_PANEL
    ? ObjectOpenRecordIn.SPLIT_VIEW
    : openRecordIn;
