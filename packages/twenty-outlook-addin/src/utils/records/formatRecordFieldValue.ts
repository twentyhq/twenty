import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { type FieldMetadata } from '../../types/ObjectMetadata';
import { i18n } from '../../shared/i18n';
import { formatFieldValue } from '../agent-chat/formatFieldValue';
import { formatOptionValues } from '../metadata/formatOptionValues';

export const formatRecordFieldValue = (
  field: FieldMetadata,
  rawValue: unknown,
): string | null => {
  if (
    !isDefined(rawValue) ||
    (typeof rawValue === 'string' && !isNonEmptyString(rawValue))
  ) {
    return null;
  }

  if (
    isDefined(field.options) &&
    (field.type === 'SELECT' || field.type === 'MULTI_SELECT')
  ) {
    if (Array.isArray(rawValue) && rawValue.length === 0) {
      return null;
    }

    return (
      formatOptionValues(rawValue, field.options) ?? formatFieldValue(rawValue)
    );
  }

  if (field.type === 'BOOLEAN') {
    return rawValue === true ? i18n._('Yes') : i18n._('No');
  }

  if (
    (field.type === 'DATE' || field.type === 'DATE_TIME') &&
    typeof rawValue === 'string'
  ) {
    const date = new Date(rawValue);

    if (Number.isNaN(date.getTime())) {
      return rawValue;
    }

    return field.type === 'DATE'
      ? date.toLocaleDateString(i18n.locale)
      : date.toLocaleString(i18n.locale, {
          dateStyle: 'medium',
          timeStyle: 'short',
        });
  }

  return formatFieldValue(rawValue);
};
