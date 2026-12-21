import { type RecordFieldColumnKind } from '@/object-record/record-column-scope/types/RecordFieldColumnKind';

// A total over a lookup or a summary would count related records instead of the displayed values.
export const canAggregateRecordFieldColumn = (
  kind: RecordFieldColumnKind['kind'] | undefined,
) => kind !== 'lookup' && kind !== 'summary';
