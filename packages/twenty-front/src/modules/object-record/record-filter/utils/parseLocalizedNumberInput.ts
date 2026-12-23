import { type NumberFormatSeparators } from '@/localization/utils/getSeparatorsForNumberFormat';

const NUMBER_BEING_TYPED_REGEX = /^-?\d*\.?\d*$/;
const SINGLE_THOUSANDS_GROUP_REGEX = /^-?[1-9]\d{0,2}[.,]\d{3}$/;
const GROUPED_NUMBER_WITH_RADIX_REGEX =
  /^-?\d{1,3}(?:(?:,\d{3})+\.|(?:\.\d{3})+,)\d*$/;

export const parseLocalizedNumberInput = (
  text: string,
  { thousandsSeparator, radix }: NumberFormatSeparators,
): string | undefined => {
  const compactText = text.replace(/[\s'’]/g, '');

  // Two different separators settle the format, whatever the user's preference
  if (GROUPED_NUMBER_WITH_RADIX_REGEX.test(compactText)) {
    return compactText.replace(/[.,](?=.*[.,])/g, '').replace(',', '.');
  }

  const isThousandsSeparatorUsedAsRadix =
    compactText.split(thousandsSeparator).length === 2 &&
    !compactText.includes(radix) &&
    !SINGLE_THOUSANDS_GROUP_REGEX.test(compactText);

  const normalizedText = compactText
    .replaceAll(thousandsSeparator, isThousandsSeparatorUsedAsRadix ? '.' : '')
    .replaceAll(radix, '.');

  return NUMBER_BEING_TYPED_REGEX.test(normalizedText)
    ? normalizedText
    : undefined;
};
