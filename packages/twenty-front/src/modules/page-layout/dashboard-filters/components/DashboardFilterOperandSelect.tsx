import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';
import {
  type PageLayoutFilterDefaultValue,
  type ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardFilterOperandSelectProps = {
  filterId: string;
  operands: ViewFilterOperand[];
  filterValue: PageLayoutFilterDefaultValue;
};

export const DashboardFilterOperandSelect = ({
  filterId,
  operands,
  filterValue,
}: DashboardFilterOperandSelectProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();

  const operandOptions: SelectOption[] = operands.map((operand) => ({
    label: getOperandLabel(operand),
    value: operand,
  }));

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = operands.find((filterOperand) => filterOperand === value);

    if (!isDefined(operand)) {
      return;
    }

    setDashboardFilterValue({
      filterId,
      value: {
        operand,
        value: isRecordFilterOperandExpectingValue(operand)
          ? filterValue.value
          : '',
      },
    });
  };

  return (
    <DropdownMenuInnerSelect
      dropdownId={`dashboard-filter-${filterId}-operand`}
      aria-label={t`Operand`}
      selectedOption={
        operandOptions.find(({ value }) => value === filterValue.operand) ??
        operandOptions[0]
      }
      onChange={handleOperandChange}
      options={operandOptions}
      widthInPixels={GenericDropdownContentWidth.ExtraLarge}
    />
  );
};
