import { useLingui } from '@lingui/react/macro';
import { type RecordFilterOperand } from 'twenty-shared/types';
import { Dropdown } from 'twenty-ui/components/navigation';

import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useOperandTimeZoneAbbreviation } from '@/object-record/record-filter/hooks/useOperandTimeZoneAbbreviation';

type RecordFilterChipOperandMenuProps = {
  operands: readonly RecordFilterOperand[];
  selectedOperand: RecordFilterOperand;
  onOperandSelect: (operand: RecordFilterOperand) => void;
};

export const RecordFilterChipOperandMenu = ({
  operands,
  selectedOperand,
  onOperandSelect,
}: RecordFilterChipOperandMenuProps) => {
  const { t } = useLingui();
  const timeZoneAbbreviation = useOperandTimeZoneAbbreviation();

  return (
    <Dropdown.Section>
      <Dropdown.SelectionGroup
        aria-label={t`Conditions`}
        value={selectedOperand}
        closeOnSelect={false}
      >
        {operands.map((operand) => (
          <Dropdown.OptionItem
            key={operand}
            value={operand}
            onSelect={() => onOperandSelect(operand)}
          >
            {getOperandLabel(operand, timeZoneAbbreviation)}
          </Dropdown.OptionItem>
        ))}
      </Dropdown.SelectionGroup>
    </Dropdown.Section>
  );
};
