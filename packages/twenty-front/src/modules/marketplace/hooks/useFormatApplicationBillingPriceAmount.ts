import { useCallback } from 'react';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { getCurrencyPrefix } from '@/localization/utils/getCurrencyPrefix';

export const useFormatApplicationBillingPriceAmount = () => {
  const { formatNumber } = useNumberFormat();

  const formatApplicationBillingPriceAmount = useCallback(
    ({
      amountCents,
      currency,
    }: {
      amountCents: number;
      currency: string;
    }): string =>
      `${getCurrencyPrefix(currency)}${formatNumber(amountCents / 100, {
        decimals: 2,
        minimumDecimals: 2,
      })}`,
    [formatNumber],
  );

  return { formatApplicationBillingPriceAmount };
};
