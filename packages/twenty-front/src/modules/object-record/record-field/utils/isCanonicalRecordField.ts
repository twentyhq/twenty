import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { isDefined } from 'twenty-shared/utils';

// A missing flag means canonical: the server defaults every view field to it
export const isCanonicalRecordField = (
  recordField: Pick<RecordField, 'isCanonical'>,
) => !isDefined(recordField.isCanonical) || recordField.isCanonical;
