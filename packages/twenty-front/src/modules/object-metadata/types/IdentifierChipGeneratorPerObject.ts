import { type RecordChipData } from '@/object-record/record-field/ui/types/RecordChipData';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

export type IdentifierChipGeneratorPerObject = Partial<
  Record<string, (record: ObjectRecord) => RecordChipData>
>;
