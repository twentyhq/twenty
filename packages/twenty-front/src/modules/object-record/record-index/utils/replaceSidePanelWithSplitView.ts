import { type OpenRecordInWithoutSidePanel } from '@/object-record/record-index/types/OpenRecordInWithoutSidePanel';
import { OpenRecordIn } from 'twenty-shared/types';

export const replaceSidePanelWithSplitView = (
  openRecordIn: OpenRecordIn,
): OpenRecordInWithoutSidePanel =>
  openRecordIn === OpenRecordIn.SIDE_PANEL
    ? OpenRecordIn.SPLIT_VIEW
    : openRecordIn;
