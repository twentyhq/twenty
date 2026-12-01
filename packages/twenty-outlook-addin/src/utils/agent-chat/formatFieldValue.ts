import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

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

const joinNonEmptyValues = (values: (string | null)[]): string | null => {
  const nonEmptyValues = values.filter(isNonEmptyString);

  return nonEmptyValues.length > 0 ? nonEmptyValues.join(', ') : null;
};

const truncate = (text: string) =>
  text.length > VALUE_MAX_LENGTH ? `${text.slice(0, VALUE_MAX_LENGTH)}…` : text;

const readString = ({
  record,
  key,
}: {
  record: Record<string, unknown>;
  key: string;
}) => (isNonEmptyString(record[key]) ? record[key] : null);

const formatComposite = (record: Record<string, unknown>): string | null => {
  const link = readString({ record, key: 'primaryLinkUrl' });

  if (isDefined(link)) {
    return link.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  const email = readString({ record, key: 'primaryEmail' });

  if (isDefined(email)) {
    return email;
  }

  const phone = readString({ record, key: 'primaryPhoneNumber' });

  if (isDefined(phone)) {
    const callingCode = readString({ record, key: 'primaryPhoneCallingCode' });

    return !isDefined(callingCode) ? phone : `${callingCode} ${phone}`;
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
