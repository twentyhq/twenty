import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isFilterValueTypedAsText } from '@/object-record/record-filter/utils/isFilterValueTypedAsText';

export const isRecordFilterValueTypedInline = ({
  type,
  operand,
  subFieldName,
}: Pick<RecordFilter, 'type' | 'operand' | 'subFieldName'>) =>
  isFilterValueTypedAsText({ type, subFieldName }) &&
  isRecordFilterOperandExpectingValue(operand);
