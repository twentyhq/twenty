import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type MouseEvent } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';
import { FilterChip } from 'twenty-ui/components/input';
import { type IconComponent, IconX } from 'twenty-ui/icon';
import {
  OverflowingTextTooltipModeProvider,
  OverflowingTextWithTooltip,
} from 'twenty-ui/primitives/typography';

import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { getOperandSegmentLabel } from '@/object-record/object-filter-dropdown/utils/getOperandSegmentLabel';
import { useOperandTimeZoneAbbreviation } from '@/object-record/record-filter/hooks/useOperandTimeZoneAbbreviation';

type RecordFilterChipProps = {
  fieldLabel: string;
  operand: RecordFilterOperand;
  valueLabel: string;
  Icon: IconComponent;
  isEditorOpen: boolean;
  onClick?: () => void;
  onRemove: () => void;
};

export const RecordFilterChip = ({
  fieldLabel,
  operand,
  valueLabel,
  Icon,
  isEditorOpen,
  onClick,
  onRemove,
}: RecordFilterChipProps) => {
  const { t } = useLingui();
  const timeZoneAbbreviation = useOperandTimeZoneAbbreviation();

  const operandLabel = getOperandSegmentLabel({
    operand,
    timeZoneAbbreviation,
  });

  const isOperandLabelSymbol =
    operand === RecordFilterOperand.GREATER_THAN_OR_EQUAL ||
    operand === RecordFilterOperand.LESS_THAN_OR_EQUAL;

  const handleRemoveClick = (event: MouseEvent) => {
    event.stopPropagation();
    onRemove();
  };

  return (
    // The default mode only shows the tooltip from the second hover on.
    <OverflowingTextTooltipModeProvider mode="measure-on-open">
      <FilterChip.Root aria-label={t`${fieldLabel} filter`}>
        <FilterChip.Property
          aria-haspopup="dialog"
          aria-expanded={isEditorOpen}
          onClick={onClick}
          startIcon={<Icon />}
        >
          <OverflowingTextWithTooltip text={fieldLabel} tooltipPlace="top" />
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
            <OverflowingTextWithTooltip text={valueLabel} tooltipPlace="top" />
          </FilterChip.Value>
        )}
        <FilterChip.Action
          aria-label={t`Remove ${fieldLabel} filter`}
          onClick={handleRemoveClick}
        >
          <IconX />
        </FilterChip.Action>
      </FilterChip.Root>
    </OverflowingTextTooltipModeProvider>
  );
};
