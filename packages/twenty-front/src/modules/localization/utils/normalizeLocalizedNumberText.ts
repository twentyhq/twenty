import { NumberFormat } from '@/localization/constants/NumberFormat';
import { detectNumberFormat } from '@/localization/utils/detection/detectNumberFormat';
import { isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

// Intl output uses no-break spaces and typographic apostrophes, so pasted display values must match too
const SEPARATOR_PATTERNS_BY_NUMBER_FORMAT = {
  [NumberFormat.COMMAS_AND_DOT]: { group: ',', radix: '\\.' },
  [NumberFormat.DOTS_AND_COMMA]: { group: '\\.', radix: ',' },
  [NumberFormat.SPACES_AND_COMMA]: {
    group: '[\\u0020\\u00A0\\u202F]',
    radix: ',',
  },
  [NumberFormat.APOSTROPHE_AND_DOT]: {
    group: '[\\u0027\\u2019]',
    radix: '\\.',
  },
} as const;

const resolveNumberFormat = (numberFormat: NumberFormat) =>
  numberFormat === NumberFormat.SYSTEM
    ? NumberFormat[detectNumberFormat()]
    : numberFormat;

export const normalizeLocalizedNumberText = ({
  text,
  numberFormat,
}: {
  text: string;
  numberFormat: NumberFormat;
}): string => {
  const resolvedNumberFormat = resolveNumberFormat(numberFormat);

  if (
    !Number.isNaN(Number(text)) ||
    resolvedNumberFormat === NumberFormat.SYSTEM
  ) {
    return text;
  }

  const { group, radix } =
    SEPARATOR_PATTERNS_BY_NUMBER_FORMAT[resolvedNumberFormat];

  const match = new RegExp(
    `^([+-]?)(\\d{1,3}(?:${group}\\d{3})+|\\d+)(?:${radix}(\\d+))?$`,
  ).exec(text);

  if (isNull(match)) {
    return text;
  }

  const [, sign, integerPart, fractionPart] = match;
  const integerDigits = integerPart.replace(/\D/g, '');

  return isDefined(fractionPart)
    ? `${sign}${integerDigits}.${fractionPart}`
    : `${sign}${integerDigits}`;
};
