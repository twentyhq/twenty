import {
  FieldMetadataType,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

export const buildRatioNumeratorGqlOperationFilter = ({
  ratioField,
  optionValue,
}: {
  ratioField: Pick<FlatFieldMetadata, 'name' | 'type'>;
  optionValue: string;
}): RecordGqlOperationFilter => {
  switch (ratioField.type) {
    case FieldMetadataType.BOOLEAN:
      return { [ratioField.name]: { eq: optionValue === 'true' } };
    case FieldMetadataType.MULTI_SELECT:
      return { [ratioField.name]: { containsAny: [optionValue] } };
    default:
      return { [ratioField.name]: { eq: optionValue } };
  }
};
