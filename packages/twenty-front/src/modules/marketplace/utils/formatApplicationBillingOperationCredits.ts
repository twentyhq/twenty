import { t } from '@lingui/core/macro';
import { INTERNAL_CREDITS_PER_DISPLAY_CREDIT } from 'twenty-shared/constants';

import { type NumberFormat } from '@/localization/constants/NumberFormat';
import { formatNumber } from '@/localization/utils/formatNumber';

const MICRO_CREDIT_DECIMALS = 6;

export const formatApplicationBillingOperationCredits = ({
  creditsPerUnitMicro,
  numberFormat,
}: {
  creditsPerUnitMicro: number;
  numberFormat: NumberFormat;
}): string => {
  const credits = formatNumber(
    creditsPerUnitMicro / INTERNAL_CREDITS_PER_DISPLAY_CREDIT,
    { format: numberFormat, decimals: MICRO_CREDIT_DECIMALS },
  );

  return creditsPerUnitMicro === INTERNAL_CREDITS_PER_DISPLAY_CREDIT
    ? t`${credits} credit`
    : t`${credits} credits`;
};
