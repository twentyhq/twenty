import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { RecordFilterOperand } from 'twenty-shared/types';

export const DASHBOARD_DATE_FILTER_OPERANDS = getRecordFilterOperands({
  filterType: 'DATE',
}).filter((operand) => operand !== RecordFilterOperand.IS_RELATIVE);
