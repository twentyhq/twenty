import { type I18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { formatUsdRate } from '@/partners-marketplace/format-usd-rate';
import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { SPOKEN_LANGUAGE_LABELS } from '@/partners-marketplace/spoken-language-labels';
import { titleCaseFallback } from '@/partners-marketplace/title-case-fallback';

type DescribePriceArgs = {
  hourly: string | null;
  minimum: string | null;
  i18n: I18n;
};

const describePrice = ({ hourly, minimum, i18n }: DescribePriceArgs) => {
  if (isDefined(hourly)) {
    return i18n._(msg`${hourly}/hr`);
  }
  if (isDefined(minimum) && minimum !== '$0') {
    return i18n._(msg`From ${minimum}`);
  }
  return null;
};

type DescribePartnerArgs = {
  partner: MarketplacePartner;
  i18n: I18n;
};

export const describePartner = ({ partner, i18n }: DescribePartnerArgs) => {
  const languageNames = partner.languagesSpoken.map((language) =>
    language in SPOKEN_LANGUAGE_LABELS
      ? i18n._(SPOKEN_LANGUAGE_LABELS[language])
      : titleCaseFallback(language),
  );

  return {
    place: [
      partner.city,
      isNonEmptyString(partner.country)
        ? titleCaseFallback(partner.country)
        : '',
    ]
      .filter(isNonEmptyString)
      .join(', '),
    languageNames,
    languageValue:
      languageNames.length > 3
        ? `${languageNames.slice(0, 3).join(', ')} +${languageNames.length - 3}`
        : languageNames.join(', '),
    price: describePrice({
      hourly: formatUsdRate(partner.hourlyRateUsd),
      minimum: formatUsdRate(partner.projectBudgetMinUsd),
      i18n,
    }),
  };
};
