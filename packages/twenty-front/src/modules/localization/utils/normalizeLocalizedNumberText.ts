import { type NumberFormat } from '@/localization/constants/NumberFormat';
import { getSeparatorsForNumberFormat } from '@/localization/utils/getSeparatorsForNumberFormat';
import { isDefined } from 'twenty-shared/utils';
import { canBeCastAsNumberOrNull } from '~/utils/cast-as-number-or-null';

const DIGITS_PATTERN = /^\d+$/;
const THOUSANDS_GROUP_PATTERN = /^\d{3}$/;
const LEADING_THOUSANDS_GROUP_PATTERN = /^\d{1,3}$/;

// Displayed numbers use no-break spaces and typographic apostrophes as separators
const unifySeparatorVariants = (text: string) =>
  text.replace(/[\u00A0\u202F]/g, ' ').replace(/\u2019/g, '\u0027');

const isValidlyGroupedInteger = (groups: string[]) => {
  const [leadingGroup, ...thousandsGroups] = groups;

  return thousandsGroups.length === 0
    ? DIGITS_PATTERN.test(leadingGroup)
    : LEADING_THOUSANDS_GROUP_PATTERN.test(leadingGroup) &&
        thousandsGroups.every((group) => THOUSANDS_GROUP_PATTERN.test(group));
};

export const normalizeLocalizedNumberText = ({
  text,
  numberFormat,
}: {
  text: string;
  numberFormat: NumberFormat;
}): string => {
  if (canBeCastAsNumberOrNull(text)) {
    return text;
  }

  const { thousandsSeparator, radix } =
    getSeparatorsForNumberFormat(numberFormat);

  const unifiedText = unifySeparatorVariants(text);
  const sign = /^[+-]/.test(unifiedText) ? unifiedText[0] : '';
  const unsignedText = unifiedText.slice(sign.length);

  const [integerText, fractionText, ...extraParts] = unsignedText.split(radix);

  const integerGroups = integerText.split(thousandsSeparator);

  if (
    extraParts.length > 0 ||
    !isValidlyGroupedInteger(integerGroups) ||
    (isDefined(fractionText) && !DIGITS_PATTERN.test(fractionText))
  ) {
    return text;
  }

  const integerDigits = integerGroups.join('');

  return isDefined(fractionText)
    ? `${sign}${integerDigits}.${fractionText}`
    : `${sign}${integerDigits}`;
};
