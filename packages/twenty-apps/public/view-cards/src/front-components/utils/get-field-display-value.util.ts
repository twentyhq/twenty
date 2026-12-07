import {
  isArray,
  isBoolean,
  isNonEmptyString,
  isNumber,
  isString,
} from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { RATING_VALUES } from 'src/front-components/constants/rating-values';
import { type FieldDisplayValue } from 'src/front-components/types/field-display-value.type';
import { type ViewCardField } from 'src/front-components/types/view-card-field.type';
import { type ViewCardLink } from 'src/front-components/types/view-card-link.type';
import { type ViewCardRecordChip } from 'src/front-components/types/view-card-record-chip.type';
import { getRecordLabel } from 'src/front-components/utils/get-record-label.util';
import { toPlainRecord } from 'src/front-components/utils/to-plain-record.util';

const EMPTY: FieldDisplayValue = { kind: 'empty' };

const toText = (text: string | undefined): FieldDisplayValue =>
  isNonEmptyString(text) ? { kind: 'text', text } : EMPTY;

const joinNonEmpty = ({
  values,
  separator,
}: {
  values: unknown[];
  separator: string;
}) => values.filter(isNonEmptyString).join(separator);

const toLinks = (links: ViewCardLink[]): FieldDisplayValue =>
  links.length > 0 ? { kind: 'links', links } : EMPTY;

const toPlainRecords = (value: unknown): Record<string, unknown>[] =>
  isArray(value) ? value.map(toPlainRecord).filter(isDefined) : [];

const toEmailLinks = (value: Record<string, unknown>): ViewCardLink[] =>
  [
    value.primaryEmail,
    ...(isArray(value.additionalEmails) ? value.additionalEmails : []),
  ]
    .filter(isNonEmptyString)
    .map((email) => ({ href: `mailto:${email}`, label: email }));

const toPhoneLinks = ({
  number,
  callingCode,
}: {
  number: unknown;
  callingCode: unknown;
}): ViewCardLink[] => {
  if (!isNonEmptyString(number)) {
    return [];
  }

  const label = joinNonEmpty({ values: [callingCode, number], separator: ' ' });

  return [{ href: `tel:${label.replace(/\s/g, '')}`, label }];
};

const toWebLinks = ({
  url,
  label,
}: {
  url: unknown;
  label: unknown;
}): ViewCardLink[] => {
  if (!isNonEmptyString(url)) {
    return [];
  }

  return [
    {
      // Links are often stored without a scheme, which an href needs
      href: /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}`,
      label: isNonEmptyString(label) ? label : url.replace(/^https?:\/\//, ''),
    },
  ];
};

const formatNumber = ({
  value,
  settings,
  locale,
}: {
  value: number;
  settings: Record<string, unknown> | undefined;
  locale: string | undefined;
}) => {
  const decimals = isNumber(settings?.decimals) ? settings.decimals : undefined;

  return new Intl.NumberFormat(locale, {
    style: settings?.type === 'percentage' ? 'percent' : 'decimal',
    notation: settings?.type === 'shortNumber' ? 'compact' : 'standard',
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(value);
};

const formatCompositeValue = ({
  field,
  value,
  locale,
}: {
  field: Pick<ViewCardField, 'type' | 'settings'>;
  value: Record<string, unknown>;
  locale: string | undefined;
}): FieldDisplayValue => {
  switch (field.type) {
    case 'FULL_NAME':
      return toText(
        joinNonEmpty({
          values: [value.firstName, value.lastName],
          separator: ' ',
        }),
      );
    case 'EMAILS':
      return toLinks(toEmailLinks(value));
    case 'PHONES':
      return toLinks([
        ...toPhoneLinks({
          number: value.primaryPhoneNumber,
          callingCode: value.primaryPhoneCallingCode,
        }),
        ...toPlainRecords(value.additionalPhones).flatMap((phone) =>
          toPhoneLinks({
            number: phone.number,
            callingCode: phone.callingCode,
          }),
        ),
      ]);
    case 'LINKS':
      return toLinks([
        ...toWebLinks({
          url: value.primaryLinkUrl,
          label: value.primaryLinkLabel,
        }),
        ...toPlainRecords(value.secondaryLinks).flatMap((link) =>
          toWebLinks({ url: link.url, label: link.label }),
        ),
      ]);
    case 'ADDRESS':
      return toText(
        joinNonEmpty({
          values: [
            value.addressStreet1,
            value.addressCity,
            value.addressCountry,
          ],
          separator: ', ',
        }),
      );
    case 'CURRENCY': {
      if (
        !isNumber(value.amountMicros) ||
        !isNonEmptyString(value.currencyCode)
      ) {
        return EMPTY;
      }

      const decimals = field.settings?.decimals;
      const fractionDigits = isNumber(decimals) ? decimals : 0;

      return toText(
        new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: value.currencyCode,
          ...(field.settings?.format === 'full'
            ? {
                minimumFractionDigits: fractionDigits,
                maximumFractionDigits: fractionDigits,
              }
            : { notation: 'compact' }),
        }).format(value.amountMicros / 1_000_000),
      );
    }
    case 'ACTOR':
      return toText(isString(value.name) ? value.name : '');
    case 'RICH_TEXT':
      return toText(
        isString(value.markdown)
          ? value.markdown
              .replace(/[#*_`>]/g, '')
              .replace(/\s+/g, ' ')
              .trim()
          : '',
      );
    default:
      return EMPTY;
  }
};

const toRecordChips = ({
  field,
  value,
}: {
  field: Pick<ViewCardField, 'relationTarget'>;
  value: unknown;
}): ViewCardRecordChip[] => {
  const relationTarget = field.relationTarget;
  const relatedRecords = isArray(value) ? value : [value];

  if (!isDefined(relationTarget)) {
    return [];
  }

  return relatedRecords.flatMap((value) => {
    const relatedRecord = toPlainRecord(value);

    return isNonEmptyString(relatedRecord?.id)
      ? [
          {
            recordId: relatedRecord.id,
            objectNameSingular: relationTarget.objectNameSingular,
            label: getRecordLabel({
              record: relatedRecord,
              labelIdentifierField: relationTarget.labelIdentifierField,
            }),
          },
        ]
      : [];
  });
};

export const getFieldDisplayValue = ({
  field,
  value,
  locale,
}: {
  field: ViewCardField;
  value: unknown;
  locale: string | undefined;
}): FieldDisplayValue => {
  if (!isDefined(value)) {
    return EMPTY;
  }

  switch (field.type) {
    case 'TEXT':
    case 'UUID':
      return isString(value) ? toText(value) : EMPTY;
    case 'NUMBER':
    case 'NUMERIC': {
      const numberValue = isString(value) ? Number(value) : value;

      return isNumber(numberValue) && !Number.isNaN(numberValue)
        ? toText(
            formatNumber({
              value: numberValue,
              settings: field.settings,
              locale,
            }),
          )
        : EMPTY;
    }
    case 'BOOLEAN':
      return isBoolean(value) ? { kind: 'boolean', value } : EMPTY;
    // Lists show dates without their time, as Twenty's do
    case 'DATE':
    case 'DATE_TIME': {
      if (!isString(value)) {
        return EMPTY;
      }

      // A DATE has no time zone, so it is read as stored rather than shifted to the reader's
      return toText(
        new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeZone: field.type === 'DATE' ? 'UTC' : undefined,
        }).format(
          new Date(
            field.type === 'DATE' ? `${value.slice(0, 10)}T00:00:00Z` : value,
          ),
        ),
      );
    }
    case 'SELECT':
    case 'MULTI_SELECT': {
      const selectedValues = isArray(value) ? value : [value];
      const tags = field.options
        .filter((option) => selectedValues.includes(option.value))
        .map(({ label, color }) => ({ label, color }));

      return tags.length > 0 ? { kind: 'tags', tags } : EMPTY;
    }
    case 'RATING': {
      const rating = RATING_VALUES.findIndex(
        (ratingValue) => ratingValue === value,
      );

      return rating === -1
        ? EMPTY
        : { kind: 'rating', value: rating + 1, maximum: RATING_VALUES.length };
    }
    case 'ARRAY':
      return isArray(value)
        ? toText(joinNonEmpty({ values: value, separator: ', ' }))
        : EMPTY;
    case 'FILES':
      return isArray(value)
        ? toText(
            joinNonEmpty({
              values: value.map((file) => toPlainRecord(file)?.label),
              separator: ', ',
            }),
          )
        : EMPTY;
    case 'RELATION': {
      const records = toRecordChips({ field, value });

      return records.length > 0 ? { kind: 'records', records } : EMPTY;
    }
    case 'RAW_JSON':
      return toText(JSON.stringify(value));
    default: {
      const compositeValue = toPlainRecord(value);

      return isDefined(compositeValue)
        ? formatCompositeValue({ field, value: compositeValue, locale })
        : EMPTY;
    }
  }
};
