import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

export type LinkedRecordRowLabel = {
  fieldNames: string[];
  getLabel: (linkedRecord: ObjectRecord) => string | null;
};
