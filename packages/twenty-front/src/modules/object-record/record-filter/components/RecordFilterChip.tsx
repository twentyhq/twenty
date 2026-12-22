import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type MouseEvent } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';
import { FilterChip } from 'twenty-ui/components/input';
import { type IconComponent, IconX } from 'twenty-ui/icon';

import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';

type RecordFilterChipProps = {
  fieldLabel: string;
  operand?: RecordFilterOperand;
  operandLabel: string;
  valueLabel: string;
  Icon: IconComponent;
  isEditorOpen: boolean;
  onClick?: () => void;
  onRemove: () => void;
};

export const RecordFilterChip = ({
  fieldLabel,
  operand,
  operandLabel,
  valueLabel,
  Icon,
  isEditorOpen,
  onClick,
  onRemove,
}: RecordFilterChipProps) => {
  const { t } = useLingui();

  const isOperandLabelSymbol =
    operand === RecordFilterOperand.GREATER_THAN_OR_EQUAL ||
    operand === RecordFilterOperand.LESS_THAN_OR_EQUAL;

  const handleRemoveClick = (event: MouseEvent) => {
    event.stopPropagation();
    onRemove();
  };

  return (
    <FilterChip.Root aria-label={t`${fieldLabel} filter`}>
      <FilterChip.Property
        aria-haspopup="dialog"
        aria-expanded={isEditorOpen}
        onClick={onClick}
        startIcon={<Icon />}
      >
        {fieldLabel}
      </FilterChip.Property>
      {isNonEmptyString(operandLabel) && (
        <FilterChip.Operator
          aria-haspopup="dialog"
          aria-expanded={isEditorOpen}
          onClick={onClick}
          aria-label={
            isOperandLabelSymbol ? getOperandLabel(operand) : undefined
          }
        >
          {operandLabel}
        </FilterChip.Operator>
      )}
      {isNonEmptyString(valueLabel) && (
        <FilterChip.Value
          aria-haspopup="dialog"
          aria-expanded={isEditorOpen}
          onClick={onClick}
        >
          {valueLabel}
        </FilterChip.Value>
      )}
      <FilterChip.Action
        aria-label={t`Remove ${fieldLabel} filter`}
        onClick={handleRemoveClick}
      >
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  );
};
