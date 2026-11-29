import { FormDateFieldInput } from '@/object-record/record-field/ui/form-types/components/FormDateFieldInput';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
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
};

export const FormDateRangePicker = ({
  defaultValue,
  onChange,
  readonly,
}: FormDateRangePickerProps) => {
  const { t } = useLingui();
  const { userTimezone } = useUserTimezone();
  const [resetCountByBound, setResetCountByBound] = useState<
    Record<keyof DateRangeFilterValue, number>
  >({ start: 0, end: 0 });

  const dateRange = getDateRangeFilterValueFromDateFilterValue({
    value: defaultValue,
    timeZone: userTimezone,
  });

  const handleBoundChange = ({
    bound,
    date,
  }: {
    bound: keyof DateRangeFilterValue;
    date: string | null;
  }) => {
    if (!isDefined(date)) {
      return;
    }

    // The other bound follows rather than leaving a range that ends before it starts
    const isCrossingOtherBound =
      bound === 'start' ? date > dateRange.end : date < dateRange.start;

    if (isCrossingOtherBound) {
      const otherBound = bound === 'start' ? 'end' : 'start';

      // Form inputs keep their own draft: remount only the bound that moved without focus
      setResetCountByBound((previousResetCountByBound) => ({
        ...previousResetCountByBound,
        [otherBound]: previousResetCountByBound[otherBound] + 1,
      }));
    }

    onChange(
      stringifyDateRangeFilterValue(
        isCrossingOtherBound
          ? { start: date, end: date }
          : { ...dateRange, [bound]: date },
      ),
    );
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
