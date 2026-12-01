import { doNotTranslate } from 'twenty-shared/i18n';
import { FieldMetadataType } from 'twenty-shared/types';
import {
  isDefined,
  isLabelIdentifierFieldMetadataTypes,
} from 'twenty-shared/utils';

import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { getLabelIdentifierField } from './getLabelIdentifierField';

export const buildLabelSelection = (
  objectMetadata: ObjectMetadata,
): string | null => {
  const labelField = getLabelIdentifierField(objectMetadata);

  if (
    !isDefined(labelField) ||
    !GRAPHQL_NAME_PATTERN.test(labelField.name) ||
    !isLabelIdentifierFieldMetadataTypes(labelField.type)
  ) {
    return null;
  }

  return labelField.type === FieldMetadataType.FULL_NAME
    ? doNotTranslate(`${labelField.name} { firstName lastName }`)
    : labelField.name;
};
