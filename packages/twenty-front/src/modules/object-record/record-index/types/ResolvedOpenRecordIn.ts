import { type ObjectOpenRecordIn } from 'twenty-shared/types';

export type ResolvedOpenRecordIn = Exclude<
  ObjectOpenRecordIn,
  ObjectOpenRecordIn.USER_CHOICE
>;
