import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { formatFieldValue } from '../agent-chat/formatFieldValue';
import { getLabelIdentifierField } from '../metadata/getLabelIdentifierField';

export const getRecordLabel = ({
  objectMetadata,
  record,
}: {
  objectMetadata: ObjectMetadata;
  record: Record<string, unknown>;
}): string => {
  const labelField = getLabelIdentifierField(objectMetadata);
  const label = isDefined(labelField)
    ? formatFieldValue(record[labelField.name], { isTruncated: false })
    : null;

  // Same fallback as Twenty: a record without a name never shows its id
  return isNonEmptyString(label) ? label : i18n._('Untitled');
};
