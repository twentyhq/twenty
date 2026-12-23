import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type FocusEventHandler,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { FilterChip } from 'twenty-ui/components/input';
import {
  IconAdjustments,
  type IconComponent,
  IconRestore,
  IconX,
} from 'twenty-ui/icon';
import {
  OverflowingTextTooltipModeProvider,
  OverflowingTextWithTooltip,
} from 'twenty-ui/primitives/typography';

import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { getOperandSegmentLabel } from '@/object-record/object-filter-dropdown/utils/getOperandSegmentLabel';
import { useOperandTimeZoneAbbreviation } from '@/object-record/record-filter/hooks/useOperandTimeZoneAbbreviation';
import { type RecordFilterChipSegment } from '@/object-record/record-filter/types/RecordFilterChipSegment';

type RecordFilterChipProps = {
  fieldLabel: string;
  operand?: RecordFilterOperand;
  valueLabel: string;
  valueInput?: ReactNode;
  Icon?: IconComponent;
  isFieldEditable?: boolean;
  isOperandEditable?: boolean;
  isEditorOpen?: boolean;
  openedSegment?: RecordFilterChipSegment;
  onSegmentClick?: (
    segment: RecordFilterChipSegment,
    event: MouseEvent<HTMLButtonElement>,
  ) => void;
  onRemove?: () => void;
  onCustomize?: () => void;
  onReset?: () => void;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  clickOutsideId?: string;
  valueSegmentRef?: Ref<HTMLElement>;
  ref?: Ref<HTMLDivElement>;
};

export const RecordFilterChip = ({
  fieldLabel,
  operand,
  valueLabel,
  valueInput,
  Icon,
  isFieldEditable = true,
  isOperandEditable = true,
  isEditorOpen,
  openedSegment,
  onSegmentClick,
  onRemove,
  onCustomize,
  onReset,
  onBlur,
  clickOutsideId,
  valueSegmentRef,
  ref,
}: RecordFilterChipProps) => {
  const { t } = useLingui();
  const timeZoneAbbreviation = useOperandTimeZoneAbbreviation();

  const operandLabel = isDefined(operand)
    ? getOperandSegmentLabel({ operand, timeZoneAbbreviation })
    : '';

  const handleSegmentClick =
    (segment: RecordFilterChipSegment) =>
    (event: MouseEvent<HTMLButtonElement>) =>
      onSegmentClick?.(segment, event);

  const menuPopupType =
    isDefined(onSegmentClick) || isDefined(isEditorOpen) ? 'dialog' : undefined;

  const getIsSegmentExpanded = (segment: RecordFilterChipSegment) =>
    isDefined(onSegmentClick) ? openedSegment === segment : isEditorOpen;

  const isOperandLabelSymbol =
    operand === RecordFilterOperand.GREATER_THAN_OR_EQUAL ||
    operand === RecordFilterOperand.LESS_THAN_OR_EQUAL;

  const keepInlineValueFocused = (event: MouseEvent) => event.preventDefault();

  const handleRemoveClick = (event: MouseEvent) => {
    event.stopPropagation();
    onRemove?.();
  };

  return (
    // The default mode only shows the tooltip from the second hover on.
    <OverflowingTextTooltipModeProvider mode="measure-on-open">
      <FilterChip.Root
        ref={ref}
        aria-label={t`${fieldLabel} filter`}
        data-click-outside-id={clickOutsideId}
        onBlur={onBlur}
      >
        <FilterChip.Property
          aria-haspopup={isFieldEditable ? menuPopupType : undefined}
          aria-expanded={
            isFieldEditable ? getIsSegmentExpanded('field') : undefined
          }
          data-popup-open={openedSegment === 'field' ? '' : undefined}
          startIcon={isDefined(Icon) ? <Icon /> : undefined}
          disabled={!isFieldEditable}
          onMouseDown={keepInlineValueFocused}
          onClick={handleSegmentClick('field')}
        >
          <OverflowingTextWithTooltip text={fieldLabel} tooltipPlace="top" />
        </FilterChip.Property>
        {isNonEmptyString(operandLabel) && (
          <FilterChip.Operator
            aria-haspopup={isOperandEditable ? menuPopupType : undefined}
            aria-expanded={
              isOperandEditable ? getIsSegmentExpanded('operand') : undefined
            }
            data-popup-open={openedSegment === 'operand' ? '' : undefined}
            aria-label={
              isOperandLabelSymbol ? getOperandLabel(operand) : undefined
            }
            disabled={!isOperandEditable}
            onMouseDown={keepInlineValueFocused}
            onClick={handleSegmentClick('operand')}
          >
            {operandLabel}
          </FilterChip.Operator>
        )}
        {isDefined(valueInput)
          ? valueInput
          : isNonEmptyString(valueLabel) && (
              <FilterChip.Value
                ref={valueSegmentRef}
                aria-haspopup={menuPopupType}
                aria-expanded={getIsSegmentExpanded('value')}
                data-popup-open={openedSegment === 'value' ? '' : undefined}
                onClick={handleSegmentClick('value')}
              >
                <OverflowingTextWithTooltip
                  text={valueLabel}
                  tooltipPlace="top"
                />
              </FilterChip.Value>
            )}
        {isDefined(onCustomize) && (
          <FilterChip.Action
            aria-label={t`Customize filter`}
            onMouseDown={keepInlineValueFocused}
            onClick={onCustomize}
          >
            <IconAdjustments />
          </FilterChip.Action>
        )}
        {isDefined(onReset) && (
          <FilterChip.Action
            aria-label={t`Reset ${fieldLabel} filter`}
            onMouseDown={keepInlineValueFocused}
            onClick={onReset}
          >
            <IconRestore />
          </FilterChip.Action>
        )}
        {isDefined(onRemove) && (
          <FilterChip.Action
            aria-label={
              isNonEmptyString(operandLabel)
                ? t`Remove ${fieldLabel} filter`
                : t`Remove filter`
            }
            onClick={handleRemoveClick}
          >
            <IconX />
          </FilterChip.Action>
        )}
      </FilterChip.Root>
    </OverflowingTextTooltipModeProvider>
  );
};
