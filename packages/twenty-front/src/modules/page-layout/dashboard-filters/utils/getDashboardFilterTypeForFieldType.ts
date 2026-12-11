import { FieldMetadataType } from 'twenty-shared/types';
import { isFieldMetadataDateKind } from 'twenty-shared/utils';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

export const getDashboardFilterTypeForFieldType = (
  fieldType: FieldMetadataType,
): PageLayoutFilterType | undefined => {
  if (isFieldMetadataDateKind(fieldType)) {
    return PageLayoutFilterType.DATE;
  }

  if (
    fieldType === FieldMetadataType.SELECT ||
    fieldType === FieldMetadataType.MULTI_SELECT
  ) {
    return PageLayoutFilterType.SELECT;
  }

  return undefined;
};
