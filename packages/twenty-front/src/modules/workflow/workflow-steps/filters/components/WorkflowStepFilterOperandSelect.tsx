import { DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET } from '@/object-record/advanced-filter/constants/DefaultAdvancedFilterDropdownSideOffset';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { convertDateTimeFilterValue } from '@/object-record/object-filter-dropdown/utils/convertDateTimeFilterValue';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useGetRelativeDateFilterWithUserTimezone } from '@/object-record/record-filter/hooks/useGetRelativeDateFilterWithUserTimezone';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { WORKFLOW_TIMEZONE } from '@/workflow/constants/WorkflowTimeZone';

import { useUpsertStepFilterSettings } from '@/workflow/workflow-steps/filters/hooks/useUpsertStepFilterSettings';
import { WorkflowStepFilterContext } from '@/workflow/workflow-steps/filters/states/context/WorkflowStepFilterContext';
import { getStepFilterOperands } from '@/workflow/workflow-steps/filters/utils/getStepFilterOperands';
import { useContext } from 'react';
import { DEFAULT_RELATIVE_DATE_FILTER_VALUE } from 'twenty-shared/constants';
import { ViewFilterOperand, type StepFilter } from 'twenty-shared/types';
import {
  dateRangeFilterValueSchema,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';

const getDateFilterValueFromRangeStart = ({
  startDay,
  operand,
  filterType,
  timeZone,
}: {
  startDay: string;
  operand: ViewFilterOperand;
  filterType: StepFilter['type'];
  timeZone: string;
}) =>
  filterType === 'DATE' || operand === ViewFilterOperand.IS
    ? startDay
    : (convertDateTimeFilterValue({
        value: startDay,
        targetOperand: operand,
        timeZone,
      }) ?? '');

type WorkflowStepFilterOperandSelectProps = {
  stepFilter: StepFilter;
};

export const WorkflowStepFilterOperandSelect = ({
  stepFilter,
}: WorkflowStepFilterOperandSelectProps) => {
  const { readonly, timeZone = WORKFLOW_TIMEZONE } = useContext(
    WorkflowStepFilterContext,
  );

  const { upsertStepFilterSettings } = useUpsertStepFilterSettings();
  const operands = getStepFilterOperands({
    filterType: stepFilter.type,
    subFieldName: stepFilter.compositeFieldSubFieldName,
  });

  const options = operands.map((operand) => ({
    value: operand,
    label: getOperandLabel(operand, timeZone),
  }));

  const { getRelativeDateFilterWithUserTimezone } =
    useGetRelativeDateFilterWithUserTimezone();

  const handleChange = (operand: ViewFilterOperand) => {
    if (operand === ViewFilterOperand.IS_RELATIVE) {
      const newRelativeDateFilter = getRelativeDateFilterWithUserTimezone(
        DEFAULT_RELATIVE_DATE_FILTER_VALUE,
      );

      upsertStepFilterSettings({
        stepFilterToUpsert: {
          ...stepFilter,
          operand,
          value: JSON.stringify(newRelativeDateFilter),
        },
      });
      return;
    }

    if (operand === ViewFilterOperand.IS_BETWEEN) {
      upsertStepFilterSettings({
        stepFilterToUpsert: {
          ...stepFilter,
          operand,
          value: stringifyDateRangeFilterValue(
            getDateRangeFilterValueFromDateFilterValue({
              value: stepFilter.value,
              timeZone,
            }),
          ),
        },
      });
      return;
    }

    const previousDateRange = dateRangeFilterValueSchema.safeParse(
      stepFilter.value,
    );

    upsertStepFilterSettings({
      stepFilterToUpsert: {
        ...stepFilter,
        operand,
        value: previousDateRange.success
          ? getDateFilterValueFromRangeStart({
              startDay: previousDateRange.data.start.toString(),
              operand,
              filterType: stepFilter.type,
              timeZone,
            })
          : '',
      },
    });
  };

  return (
    <Select
      fullWidth
      dropdownWidth={GenericDropdownContentWidth.Medium}
      dropdownId={`step-filter-operand-${stepFilter.id}`}
      value={stepFilter.operand}
      options={options}
      onChange={handleChange}
      disabled={readonly}
      dropdownSideOffset={DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET}
    />
  );
};
