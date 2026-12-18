import {
  FieldMetadataType,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import {
  isFieldReferenceFilterOperator,
  isPlainObject,
} from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { isOneToManyRelationField } from '@/object-metadata/utils/isOneToManyRelationField';

export const getRelationSubscriptionFilter = ({
  filter,
  target,
}: {
  filter: RecordGqlOperationFilter;
  target: Pick<EnrichedObjectMetadataItem, 'fields'>;
}): RecordGqlOperationFilter => {
  const columns = target.fields
    .filter(
      (field) =>
        field.type !== FieldMetadataType.MORPH_RELATION &&
        !isOneToManyRelationField(field),
    )
    .map(getFieldMetadataItemGqlFieldName);

  return Object.fromEntries(
    Object.entries(filter).filter(
      ([name, condition]) =>
        columns.includes(name) &&
        !(
          isPlainObject(condition) &&
          Object.keys(condition).some(isFieldReferenceFilterOperator)
        ),
    ),
  );
};
