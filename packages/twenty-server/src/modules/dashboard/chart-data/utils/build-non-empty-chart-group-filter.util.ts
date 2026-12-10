import { isDefined } from 'twenty-shared/utils';

import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { isCompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/utils/is-composite-field-metadata-type.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';

export const buildNonEmptyChartGroupFilter = ({
  fieldMetadata,
  subFieldName,
  shouldUnnest,
}: {
  fieldMetadata: FlatFieldMetadata;
  subFieldName?: string | null;
  shouldUnnest: boolean;
}): ObjectRecordFilter => {
  const { name } = fieldMetadata;
  const notNull = { is: 'NOT_NULL' };

  if (isMorphOrRelationFlatFieldMetadata(fieldMetadata)) {
    if (!isDefined(subFieldName)) {
      return { [`${name}Id`]: notNull };
    }

    const [relatedFieldName, relatedSubFieldName] = subFieldName.split('.');
    const relatedFieldFilter = isDefined(relatedSubFieldName)
      ? { [relatedSubFieldName]: notNull }
      : notNull;

    return { [name]: { [relatedFieldName]: relatedFieldFilter } };
  }

  if (
    isCompositeFieldMetadataType(fieldMetadata.type) &&
    isDefined(subFieldName)
  ) {
    return { [name]: { [subFieldName]: notNull } };
  }

  // Unnesting maps an empty array to a null group.
  return { [name]: shouldUnnest ? { isEmptyArray: false } : notNull };
};
