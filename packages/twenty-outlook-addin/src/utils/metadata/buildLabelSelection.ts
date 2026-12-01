import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from 'twenty-shared/types';
import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { doNotTranslate } from '../../shared/utils/doNotTranslate';
import { type ObjectMetadata } from '../../types/ObjectMetadata';

export const buildLabelSelection = (
  objectMetadata: ObjectMetadata,
): string | null => {
  const labelField =
    objectMetadata.fieldsList.find(
      ({ id }) => id === objectMetadata.labelIdentifierFieldMetadataId,
    ) ?? objectMetadata.fieldsList.find(({ name }) => name === 'name');

  if (!isDefined(labelField) || !GRAPHQL_NAME_PATTERN.test(labelField.name)) {
    return null;
  }

  if (labelField.type === FieldMetadataType.FULL_NAME) {
    return doNotTranslate(`${labelField.name} { firstName lastName }`);
  }

  return [
    FieldMetadataType.TEXT,
    FieldMetadataType.UUID,
    FieldMetadataType.NUMBER,
  ].includes(labelField.type)
    ? labelField.name
    : null;
};
