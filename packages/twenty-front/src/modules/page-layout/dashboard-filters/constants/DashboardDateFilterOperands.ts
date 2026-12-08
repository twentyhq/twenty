import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

export const DASHBOARD_DATE_FILTER_OPERANDS = getRecordFilterOperands({
  filterType: 'DATE',
})
  .filter((operand) => operand !== ViewFilterOperand.IS_RELATIVE)
  .map((operand) => ViewFilterOperand[operand]);
