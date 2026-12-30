import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import {
  isRecordFilterOperandExpectingValue,
  isRecordFilterValueValid,
} from 'twenty-shared/utils';

export const hasRecordFilterValueToDisplay = (
  recordFilter: Pick<RecordFilter, 'operand' | 'value'>,
) =>
  isRecordFilterOperandExpectingValue(recordFilter.operand) &&
  isRecordFilterValueValid(recordFilter);
