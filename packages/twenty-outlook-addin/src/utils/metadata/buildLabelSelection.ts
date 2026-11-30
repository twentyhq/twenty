import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { doNotTranslate } from '../../shared/utils/doNotTranslate';
import { type ObjectMetadata } from '../../types/ObjectMetadata';

// The GraphQL selection that reads a record's display name
export const buildLabelSelection = (
  objectMetadata: ObjectMetadata,
): string | null => {
  const labelField =
    objectMetadata.fieldsList.find(
      ({ id }) => id === objectMetadata.labelIdentifierFieldMetadataId,
    ) ?? objectMetadata.fieldsList.find(({ name }) => name === 'name');

  if (labelField === undefined || !GRAPHQL_NAME_PATTERN.test(labelField.name)) {
    return null;
  }

  if (labelField.type === 'FULL_NAME') {
    return doNotTranslate(`${labelField.name} { firstName lastName }`);
  }

  return ['TEXT', 'UUID', 'NUMBER'].includes(labelField.type)
    ? labelField.name
    : null;
};
