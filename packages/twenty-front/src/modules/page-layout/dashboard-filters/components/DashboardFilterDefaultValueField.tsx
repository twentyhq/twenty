import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { type RecordFilterOperand } from 'twenty-shared/types';
import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { getOperandSegmentLabel } from '@/object-record/object-filter-dropdown/utils/getOperandSegmentLabel';
import { useOperandTimeZoneAbbreviation } from '@/object-record/record-filter/hooks/useOperandTimeZoneAbbreviation';
import { type RecordFilterChipSegment } from '@/object-record/record-filter/types/RecordFilterChipSegment';
import { SelectControl } from '@/ui/input/components/SelectControl';

const StyledRow = styled.div`
  align-items: flex-start;
  display: flex;
  flex: 1;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledOperandContainer = styled.div`
  flex: none;
  min-width: ${themeCssVariables.spacing[25]};
`;

const StyledValueContainer = styled.div`
  display: flex;
  flex: 1;
  min-width: 0;

  & > * {
    flex: 1;
  }
`;

type DashboardFilterDefaultValueFieldProps = {
  operand: RecordFilterOperand;
  isOperandEditable: boolean;
  valueLabel: string;
  valueInput?: ReactNode;
  onSegmentClick: (
    segment: RecordFilterChipSegment,
    event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>,
  ) => void;
  ref?: Ref<HTMLDivElement>;
};

export const DashboardFilterDefaultValueField = ({
  operand,
  isOperandEditable,
  valueLabel,
  valueInput,
  onSegmentClick,
  ref,
}: DashboardFilterDefaultValueFieldProps) => {
  const { t } = useLingui();
  const timeZoneAbbreviation = useOperandTimeZoneAbbreviation();

  const handleClick =
    (segment: RecordFilterChipSegment) => (event: MouseEvent<HTMLElement>) =>
      onSegmentClick(segment, event);

  const handleKeyDown =
    (segment: RecordFilterChipSegment) =>
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSegmentClick(segment, event);
      }
    };

  const renderValue = () => {
    if (isDefined(valueInput)) {
      return <StyledValueContainer>{valueInput}</StyledValueContainer>;
    }

    if (!isRecordFilterOperandExpectingValue(operand)) {
      return null;
    }

    return (
      <StyledValueContainer
        role="button"
        tabIndex={0}
        aria-label={t`Default value`}
        onClick={handleClick('value')}
        onKeyDown={handleKeyDown('value')}
      >
        <SelectControl
          selectedOption={{
            label: isNonEmptyString(valueLabel)
              ? valueLabel
              : t`Select a value`,
            value: null,
          }}
          textAccent={isNonEmptyString(valueLabel) ? 'default' : 'placeholder'}
        />
      </StyledValueContainer>
    );
  };

  return (
    <StyledRow ref={ref}>
      <StyledOperandContainer
        role="button"
        tabIndex={isOperandEditable ? 0 : undefined}
        aria-label={t`Condition`}
        aria-disabled={!isOperandEditable}
        onClick={isOperandEditable ? handleClick('operand') : undefined}
        onKeyDown={isOperandEditable ? handleKeyDown('operand') : undefined}
      >
        <SelectControl
          selectedOption={{
            label: getOperandSegmentLabel({ operand, timeZoneAbbreviation }),
            value: null,
          }}
          isDisabled={!isOperandEditable}
        />
      </StyledOperandContainer>
      {renderValue()}
    </StyledRow>
  );
};
