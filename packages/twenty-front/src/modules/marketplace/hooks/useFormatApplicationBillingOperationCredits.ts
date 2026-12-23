import { useCallback } from 'react';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { formatApplicationBillingOperationCredits as formatApplicationBillingOperationCreditsUtil } from '@/marketplace/utils/formatApplicationBillingOperationCredits';

export const useFormatApplicationBillingOperationCredits = () => {
  const { numberFormat } = useNumberFormat();

  const formatApplicationBillingOperationCredits = useCallback(
    (creditsPerUnitMicro: number): string =>
      formatApplicationBillingOperationCreditsUtil({
        creditsPerUnitMicro,
        numberFormat,
      }),
    [numberFormat],
  );

  return { formatApplicationBillingOperationCredits };
};
