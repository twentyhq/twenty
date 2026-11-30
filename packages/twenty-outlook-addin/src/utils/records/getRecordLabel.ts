import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { formatFieldValue } from '../agent-chat/formatFieldValue';

export const getRecordLabel = ({
  objectMetadata,
  record,
}: {
  objectMetadata: ObjectMetadata;
  record: Record<string, unknown>;
}): string => {
  const labelField =
    objectMetadata.fieldsList.find(
      ({ id }) => id === objectMetadata.labelIdentifierFieldMetadataId,
    ) ?? objectMetadata.fieldsList.find(({ name }) => name === 'name');

  const label = isDefined(labelField)
    ? formatFieldValue(record[labelField.name])
    : null;

  // Same fallback as Twenty: a record without a name never shows its id
  return isNonEmptyString(label) ? label : i18n._('Untitled');
};
