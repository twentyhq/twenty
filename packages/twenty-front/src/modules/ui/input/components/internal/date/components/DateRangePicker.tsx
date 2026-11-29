import { DatePickerCalendar } from '@/ui/input/components/internal/date/components/DatePickerCalendar';
import { DatePickerHeader } from '@/ui/input/components/internal/date/components/DatePickerHeader';
import { DatePickerInput } from '@/ui/input/components/internal/date/components/DatePickerInput';
import { DatePickerLoadingFallback } from '@/ui/input/components/internal/date/components/DatePickerLoadingFallback';
import { StyledDatePickerContainer } from '@/ui/input/components/internal/date/components/StyledDatePickerContainer';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type DateRangeFilterValue, isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

type DateRangeBound = keyof DateRangeFilterValue;

const StyledBounds = styled.div`
  display: grid;
  grid-template-columns: max-content 1fr;
`;

const StyledBoundRow = styled.label`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  column-gap: ${themeCssVariables.spacing[2]};
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  height: ${themeCssVariables.spacing[8]};
  padding: 0 ${themeCssVariables.spacing[2]};

  &[data-active] {
    background: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledBoundLabel = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

type DateRangePickerProps = {
  instanceId: string;
  dateRange: DateRangeFilterValue;
  onChange: (dateRange: DateRangeFilterValue) => void;
};

export const DateRangePicker = ({
  instanceId,
  dateRange,
  onChange,
}: DateRangePickerProps) => {
  const { t } = useLingui();
  const [activeBound, setActiveBound] = useState<DateRangeBound>('start');

  const handleBoundChange = ({
    bound,
    date,
  }: {
    bound: DateRangeBound;
    date: string | null;
  }) => {
    if (!isDefined(date)) {
      return;
    }

    // The other bound follows rather than leaving a range that ends before it starts
    const isCrossingOtherBound =
      bound === 'start' ? date > dateRange.end : date < dateRange.start;

    onChange(
      isCrossingOtherBound
        ? { start: date, end: date }
        : { ...dateRange, [bound]: date },
    );

    if (bound === 'start') {
      setActiveBound('end');
    }
  };

  const bounds: { bound: DateRangeBound; label: string }[] = [
    { bound: 'start', label: t`Start date` },
    { bound: 'end', label: t`End date` },
  ];

  return (
    <>
      <StyledBounds>
        {bounds.map(({ bound, label }) => (
          <StyledBoundRow
            key={`${bound}-${dateRange[bound]}`}
            data-active={bound === activeBound ? '' : undefined}
            onFocus={() => setActiveBound(bound)}
          >
            <StyledBoundLabel aria-hidden>{label}</StyledBoundLabel>
            <DatePickerInput
              variant="transparent"
              aria-label={label}
              date={dateRange[bound]}
              onChange={(date) => handleBoundChange({ bound, date })}
            />
          </StyledBoundRow>
        ))}
      </StyledBounds>
      <StyledDatePickerContainer>
        <DatePickerCalendar
          loadingFallback={<DatePickerLoadingFallback />}
          value={dateRange[activeBound]}
          viewedDate={dateRange[activeBound]}
          highlightedRange={dateRange}
          onSelect={(date) => handleBoundChange({ bound: activeBound, date })}
          renderHeader={(header) => (
            <DatePickerHeader
              instanceId={instanceId}
              date={dateRange[activeBound]}
              viewedMonth={header.viewedMonth}
              onChangeMonth={header.onMonthChange}
              onChangeYear={header.onYearChange}
              onAddMonth={header.onNextMonth}
              onSubtractMonth={header.onPreviousMonth}
              prevMonthButtonDisabled={header.isPreviousMonthDisabled}
              nextMonthButtonDisabled={header.isNextMonthDisabled}
              hideInput
            />
          )}
        />
      </StyledDatePickerContainer>
    </>
  );
};
