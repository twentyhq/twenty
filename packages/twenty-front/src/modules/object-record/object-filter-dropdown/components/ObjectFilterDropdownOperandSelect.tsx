import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useTimeZoneAbbreviationForNowInUserTimeZone } from '@/object-record/record-filter/hooks/useTimeZoneAbbreviationForNowInUserTimeZone';
import { type RecordFilterOperand } from 'twenty-shared/types';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { useLingui } from '@lingui/react/macro';

type ObjectFilterDropdownOperandSelectProps = {
  dropdownId: string;
  operand: RecordFilterOperand;
  operands: readonly RecordFilterOperand[];
  isDateFilter: boolean;
  onChange: (operand: RecordFilterOperand) => void;
};

export const ObjectFilterDropdownOperandSelect = ({
  dropdownId,
  operand,
  operands,
  isDateFilter,
  onChange,
}: ObjectFilterDropdownOperandSelectProps) => {
  const { t } = useLingui();
  const { userTimeZoneAbbreviation } =
    useTimeZoneAbbreviationForNowInUserTimeZone();

  const { isSystemTimezone } = useUserTimezone();

  const timeZoneAbbreviation = !isSystemTimezone
    ? userTimeZoneAbbreviation
    : null;

  const options = operands.map((operand) => ({
    label: getOperandLabel(operand, timeZoneAbbreviation),
    value: operand,
  })) as SelectOption[];

  const selectedOption =
    options.find((option) => option.value === operand) ?? options[0];

  return (
    <DropdownMenuInnerSelect
      dropdownId={dropdownId}
      aria-label={t`Operand`}
      selectedOption={selectedOption}
      onChange={({ value }) => {
        const nextOperand = operands.find((operand) => operand === value);

        if (nextOperand) {
          onChange(nextOperand);
        }
      }}
      options={options}
      widthInPixels={
        isDateFilter
          ? DATE_PICKER_DROPDOWN_CONTENT_WIDTH
          : GenericDropdownContentWidth.ExtraLarge
      }
    />
  );
};
