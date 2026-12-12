import { FormDateFieldInput } from '@/object-record/record-field/ui/form-types/components/FormDateFieldInput';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { applyDateRangeBoundChange } from '@/ui/input/components/internal/date/utils/applyDateRangeBoundChange';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import {
  type DateRangeFilterValue,
  isDefined,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: repeat(2, minmax(0, 1fr));
`;

type FormDateRangePickerProps = {
  defaultValue?: string;
  onChange: (value: string) => void;
  readonly?: boolean;
  timeZone?: string;
};

export const FormDateRangePicker = ({
  defaultValue,
  onChange,
  readonly,
  timeZone,
}: FormDateRangePickerProps) => {
  const { t } = useLingui();
  const { userTimezone } = useUserTimezone();
  const [resetCountByBound, setResetCountByBound] = useState<
    Record<keyof DateRangeFilterValue, number>
  >({ start: 0, end: 0 });

  const dateRange = getDateRangeFilterValueFromDateFilterValue({
    value: defaultValue,
    timeZone: timeZone ?? userTimezone,
  });

  const remountBound = (bound: keyof DateRangeFilterValue) => {
    setResetCountByBound((previousResetCountByBound) => ({
      ...previousResetCountByBound,
      [bound]: previousResetCountByBound[bound] + 1,
    }));
  };

  const handleBoundChange = ({
    bound,
    date,
  }: {
    bound: keyof DateRangeFilterValue;
    date: string | null;
  }) => {
    if (!isDefined(date)) {
      remountBound(bound);
      return;
    }

    const { dateRange: nextDateRange, isCrossingOtherBound } =
      applyDateRangeBoundChange({ dateRange, bound, date });

    if (isCrossingOtherBound) {
      remountBound(bound === 'start' ? 'end' : 'start');
    }

    onChange(stringifyDateRangeFilterValue(nextDateRange));
  };

  return (
    <StyledContainer>
      <FormDateFieldInput
        key={`start-${resetCountByBound.start}`}
        label={t`Start date`}
        defaultValue={dateRange.start}
        onChange={(date) => handleBoundChange({ bound: 'start', date })}
        readonly={readonly}
      />
      <FormDateFieldInput
        key={`end-${resetCountByBound.end}`}
        label={t`End date`}
        defaultValue={dateRange.end}
        onChange={(date) => handleBoundChange({ bound: 'end', date })}
        readonly={readonly}
      />
    </StyledContainer>
  );
};
