import { type OpenRecordIn } from 'twenty-shared/types';

export type OpenRecordInWithoutSidePanel = Exclude<
  OpenRecordIn,
  OpenRecordIn.SIDE_PANEL
>;
