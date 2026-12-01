import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { doNotTranslate } from 'twenty-shared/i18n';

const VALUE_MAX_LENGTH = 160;
const ID_SUFFIX = doNotTranslate('Id');

const ADDRESS_FIELD_NAMES = [
  'addressStreet1',
  'addressStreet2',
  'addressPostcode',
  'addressCity',
  'addressState',
  'addressCountry',
];

const joinNonEmptyValues = (values: (string | null)[]): string | null => {
  const nonEmptyValues = values.filter(isNonEmptyString);

  return nonEmptyValues.length > 0 ? nonEmptyValues.join(', ') : null;
};

const readString = ({
  record,
  key,
}: {
  record: Record<string, unknown>;
  key: string;
}) => (isNonEmptyString(record[key]) ? record[key] : null);

// Cut on grapheme boundaries so an emoji or accented letter is never split
const truncate = (text: string) => {
  const graphemes = Array.from(
    new Intl.Segmenter().segment(text),
    ({ segment }) => segment,
  );

  return graphemes.length > VALUE_MAX_LENGTH
    ? `${graphemes.slice(0, VALUE_MAX_LENGTH).join('')}…`
    : text;
};

const readStrings = ({
  record,
  key,
}: {
  record: Record<string, unknown>;
  key: string;
}): string[] => {
  const value = record[key];

  return Array.isArray(value) ? value.filter(isNonEmptyString) : [];
};

const readSecondaryLinks = (record: Record<string, unknown>): string[] => {
  const { secondaryLinks } = record;

  if (!Array.isArray(secondaryLinks)) {
    return [];
  }

  return secondaryLinks
    .filter(isPlainObject)
    .map((link) => readString({ record: link, key: 'url' }))
    .filter(isNonEmptyString);
};

// The primary phone uses primaryPhone* keys; additionalPhones entries use number and callingCode
const formatPhone = ({
  phone,
  numberKey,
  callingCodeKey,
}: {
  phone: Record<string, unknown>;
  numberKey: string;
  callingCodeKey: string;
}): string | null => {
  const number = readString({ record: phone, key: numberKey });
  const callingCode = readString({ record: phone, key: callingCodeKey });

  if (!isDefined(number)) {
    return null;
  }

  return isDefined(callingCode) ? `${callingCode} ${number}` : number;
};

const readAdditionalPhones = (record: Record<string, unknown>): string[] => {
  const { additionalPhones } = record;

  if (!Array.isArray(additionalPhones)) {
    return [];
  }

  return additionalPhones
    .filter(isPlainObject)
    .map((phone) =>
      formatPhone({
        phone,
        numberKey: 'number',
        callingCodeKey: 'callingCode',
      }),
    )
    .filter(isNonEmptyString);
};

const stripUrlScheme = (url: string) =>
  url.replace(/^https?:\/\//, '').replace(/\/$/, '');

const formatComposite = (record: Record<string, unknown>): string | null => {
  const link = readString({ record, key: 'primaryLinkUrl' });

  if (isDefined(link)) {
    return joinNonEmptyValues(
      [link, ...readSecondaryLinks(record)].map(stripUrlScheme),
    );
  }

  const email = readString({ record, key: 'primaryEmail' });

  if (isDefined(email)) {
    return joinNonEmptyValues([
      email,
      ...readStrings({ record, key: 'additionalEmails' }),
    ]);
  }

  // Additional phones still show when the primary number is empty
  if ('primaryPhoneNumber' in record || 'additionalPhones' in record) {
    return joinNonEmptyValues([
      formatPhone({
        phone: record,
        numberKey: 'primaryPhoneNumber',
        callingCodeKey: 'primaryPhoneCallingCode',
      }),
      ...readAdditionalPhones(record),
    ]);
  }

  if ('firstName' in record || 'lastName' in record) {
    const fullName = [
      readString({ record, key: 'firstName' }),
      readString({ record, key: 'lastName' }),
    ]
      .filter(isNonEmptyString)
      .join(' ');

    return isNonEmptyString(fullName) ? fullName : null;
  }

  if (typeof record.amountMicros === 'number') {
    const amount = record.amountMicros / 1_000_000;
    const currencyCode = readString({ record, key: 'currencyCode' });

    return !isDefined(currencyCode)
      ? String(amount)
      : `${amount} ${currencyCode}`;
  }

  return joinNonEmptyValues(
    ADDRESS_FIELD_NAMES.map((key) => readString({ record, key })),
  );
};

const formatOtherObject = (record: Record<string, unknown>): string | null => {
  return joinNonEmptyValues(
    Object.entries(record)
      .filter(([key]) => key !== 'id' && !key.endsWith(ID_SUFFIX))
      .map(([, nestedValue]) => formatFullValue(nestedValue)),
  );
};

const formatFullValue = (value: unknown): string | null => {
  if (isString(value)) {
    return isNonEmptyString(value) ? value : null;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (Array.isArray(value)) {
    return joinNonEmptyValues(value.map(formatFullValue));
  }

  if (isPlainObject(value)) {
    return formatComposite(value) ?? formatOtherObject(value);
  }

  return null;
};

// Truncated for display; an approval card asks for the full value so nothing approved goes unseen
export const formatFieldValue = (
  value: unknown,
  { isTruncated = true }: { isTruncated?: boolean } = {},
): string | null => {
  const formattedValue = formatFullValue(value);

  return isDefined(formattedValue) && isTruncated
    ? truncate(formattedValue)
    : formattedValue;
};
