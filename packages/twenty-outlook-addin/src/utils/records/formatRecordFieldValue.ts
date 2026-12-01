import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from 'twenty-shared/types';
import { type FieldMetadata } from '../../types/ObjectMetadata';
import { i18n } from '../../shared/i18n';
import { doNotTranslate } from 'twenty-shared/i18n';
import { formatFieldValue } from '../agent-chat/formatFieldValue';
import { formatOptionValues } from '../metadata/formatOptionValues';

export const formatRecordFieldValue = ({
  field,
  rawValue,
}: {
  field: FieldMetadata;
  rawValue: unknown;
}): string | null => {
  if (
    !isDefined(rawValue) ||
    (typeof rawValue === 'string' && !isNonEmptyString(rawValue))
  ) {
    return null;
  }

  if (
    isDefined(field.options) &&
    (field.type === FieldMetadataType.SELECT ||
      field.type === FieldMetadataType.MULTI_SELECT ||
      field.type === FieldMetadataType.RATING)
  ) {
    if (Array.isArray(rawValue) && rawValue.length === 0) {
      return null;
    }

    return (
      formatOptionValues({ rawValue, options: field.options }) ??
      formatFieldValue(rawValue)
    );
  }

  if (field.type === FieldMetadataType.BOOLEAN) {
    return rawValue === true ? i18n._('Yes') : i18n._('No');
  }

  if (
    (field.type === FieldMetadataType.DATE ||
      field.type === FieldMetadataType.DATE_TIME) &&
    typeof rawValue === 'string'
  ) {
    const date = new Date(rawValue);

    if (Number.isNaN(date.getTime())) {
      return rawValue;
    }

    // A DATE is a calendar day sent as yyyy-MM-dd (read as UTC midnight): show that day everywhere
    return field.type === FieldMetadataType.DATE
      ? date.toLocaleDateString(i18n.locale, {
          timeZone: doNotTranslate('UTC'),
        })
      : date.toLocaleString(i18n.locale, {
          dateStyle: 'medium',
          timeStyle: 'short',
        });
  }

  return formatFieldValue(rawValue);
};
