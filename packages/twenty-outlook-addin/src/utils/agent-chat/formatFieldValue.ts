import { isNonEmptyString, isObject, isString } from '@sniptt/guards';

import { doNotTranslate } from '../../shared/utils/doNotTranslate';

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

const truncate = (text: string) =>
  text.length > VALUE_MAX_LENGTH ? `${text.slice(0, VALUE_MAX_LENGTH)}…` : text;

const readString = (record: Record<string, unknown>, key: string) =>
  isNonEmptyString(record[key]) ? record[key] : null;

// Composite fields (links, emails, names, amounts, addresses) read as their main value
const formatComposite = (record: Record<string, unknown>): string | null => {
  const link = readString(record, 'primaryLinkUrl');

  if (link !== null) {
    return link.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  const email = readString(record, 'primaryEmail');

  if (email !== null) {
    return email;
  }

  const phone = readString(record, 'primaryPhoneNumber');

  if (phone !== null) {
    const callingCode = readString(record, 'primaryPhoneCallingCode');

    return callingCode === null ? phone : `${callingCode} ${phone}`;
  }

  if ('firstName' in record || 'lastName' in record) {
    const fullName = [
      readString(record, 'firstName'),
      readString(record, 'lastName'),
    ]
      .filter(isNonEmptyString)
      .join(' ');

    return isNonEmptyString(fullName) ? fullName : null;
  }

  if (typeof record.amountMicros === 'number') {
    const amount = record.amountMicros / 1_000_000;
    const currencyCode = readString(record, 'currencyCode');

    return currencyCode === null ? String(amount) : `${amount} ${currencyCode}`;
  }

  const addressParts = ADDRESS_FIELD_NAMES.map((key) =>
    readString(record, key),
  ).filter(isNonEmptyString);

  return addressParts.length > 0 ? addressParts.join(', ') : null;
};

// Unknown shapes read as their filled-in values; raw JSON and ids never reach the person
const formatOtherObject = (record: Record<string, unknown>): string | null => {
  const values = Object.entries(record)
    .filter(([key]) => key !== 'id' && !key.endsWith(ID_SUFFIX))
    .map(([, nestedValue]) => formatFullValue(nestedValue))
    .filter(isNonEmptyString);

  return values.length > 0 ? values.join(', ') : null;
};

const formatFullValue = (value: unknown): string | null => {
  if (isString(value)) {
    return isNonEmptyString(value) ? value : null;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (Array.isArray(value)) {
    const items = value.map(formatFullValue).filter(isNonEmptyString);

    return items.length > 0 ? items.join(', ') : null;
  }

  if (isObject(value)) {
    const record = value as Record<string, unknown>;

    return formatComposite(record) ?? formatOtherObject(record);
  }

  return null;
};

// Truncated for display; an approval card asks for the full value so nothing approved goes unseen
export const formatFieldValue = (
  value: unknown,
  { isTruncated = true }: { isTruncated?: boolean } = {},
): string | null => {
  const formattedValue = formatFullValue(value);

  return formattedValue !== null && isTruncated
    ? truncate(formattedValue)
    : formattedValue;
};
