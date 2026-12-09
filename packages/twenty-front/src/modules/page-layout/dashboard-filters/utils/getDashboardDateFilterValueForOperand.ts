import { getDateFilterValueForOperand } from '@/object-record/object-filter-dropdown/utils/getDateFilterValueForOperand';
import { getDashboardDateFilterType } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterType';
import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';
import {
  type PageLayoutFilterDefaultValue,
  type ViewFilterOperand,
} from '~/generated-metadata/graphql';

export const getDashboardDateFilterValueForOperand = ({
  operand,
  previousValue,
  timeZone,
}: {
  operand: ViewFilterOperand;
  previousValue: PageLayoutFilterDefaultValue | null | undefined;
  timeZone: string;
}): PageLayoutFilterDefaultValue => {
  if (!isRecordFilterOperandExpectingValue(operand)) {
    return { operand, value: '' };
  }

  const value = previousValue?.value ?? '';

  return {
    operand,
    value: getDateFilterValueForOperand({
      operand,
      previousOperand: previousValue?.operand,
      value,
      filterType: getDashboardDateFilterType(value),
      timeZone,
    }),
  };
};
