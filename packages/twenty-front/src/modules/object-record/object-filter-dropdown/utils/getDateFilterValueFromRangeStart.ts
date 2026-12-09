import { convertDateTimeFilterValue } from '@/object-record/object-filter-dropdown/utils/convertDateTimeFilterValue';
import { RecordFilterOperand } from 'twenty-shared/types';

export const getDateFilterValueFromRangeStart = ({
  startDay,
  operand,
  filterType,
  timeZone,
}: {
  startDay: string;
  operand: RecordFilterOperand;
  filterType: string;
  timeZone: string;
}) =>
  filterType === 'DATE' || operand === RecordFilterOperand.IS
    ? startDay
    : (convertDateTimeFilterValue({
        value: startDay,
        targetOperand: operand,
        timeZone,
      }) ?? '');
