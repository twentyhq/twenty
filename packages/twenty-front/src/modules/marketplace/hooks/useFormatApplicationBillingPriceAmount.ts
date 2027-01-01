import { useCallback } from 'react';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { formatApplicationBillingPriceAmount as formatApplicationBillingPriceAmountUtil } from '@/marketplace/utils/formatApplicationBillingPriceAmount';

export const useFormatApplicationBillingPriceAmount = () => {
  const { numberFormat } = useNumberFormat();

  const formatApplicationBillingPriceAmount = useCallback(
    ({
      amountCents,
      currency,
    }: {
      amountCents: number;
      currency: string;
    }): string =>
      formatApplicationBillingPriceAmountUtil({
        amountCents,
        currency,
        numberFormat,
      }),
    [numberFormat],
  );

  return { formatApplicationBillingPriceAmount };
};
