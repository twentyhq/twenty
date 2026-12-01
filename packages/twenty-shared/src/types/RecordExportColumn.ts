import { type AggregateOperations } from '@/types/AggregateOperations';
import { type FieldMetadataType } from '@/types/FieldMetadataType';

export type RecordExportColumn = {
  fieldName: string;
  label: string;
  type: FieldMetadataType;
  subFieldName?: string;
  relationFieldName?: string;
  // The relation holds a list of records, joined into one cell
  relatedRecordList?: { totalCountKey: string };
  aggregateOperation?: `${AggregateOperations}`;
};
