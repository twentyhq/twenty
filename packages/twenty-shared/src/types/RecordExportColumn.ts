import { type AggregateOperations } from '@/types/AggregateOperations';
import { type FieldMetadataType } from '@/types/FieldMetadataType';

export type RecordExportColumn = {
  fieldName: string;
  label: string;
  type: FieldMetadataType;
  subFieldName?: string;
  // The value is read from the related record, or the connection, the record holds under this key
  relationFieldName?: string;
  // The connection's records are joined into one cell
  isRelatedRecordList?: boolean;
  aggregateOperation?: `${AggregateOperations}`;
};
