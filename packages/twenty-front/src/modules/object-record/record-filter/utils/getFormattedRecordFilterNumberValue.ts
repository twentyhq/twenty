import { isNonEmptyString } from '@sniptt/guards';

import { type useNumberFormat } from '@/localization/hooks/useNumberFormat';

const MAXIMUM_DISPLAYED_DECIMALS = 20;

export const getFormattedRecordFilterNumberValue = ({
  value,
  formatNumber,
}: {
  value: string;
  formatNumber: ReturnType<typeof useNumberFormat>['formatNumber'];
}): string | undefined => {
  const numericValue = Number(value);

  if (!isNonEmptyString(value) || !Number.isFinite(numericValue)) {
    return undefined;
  }

  return formatNumber(numericValue, { decimals: MAXIMUM_DISPLAYED_DECIMALS });
};
