import {
  computeRelationGqlFieldJoinColumnName,
  isDefined,
} from 'twenty-shared/utils';

import {
  type FieldMetadata,
  type ObjectMetadata,
} from '../../types/ObjectMetadata';

// Relations are written through their join column, such as companyId for the company relation
export const findRelationField = ({
  objectMetadata,
  argumentName,
}: {
  objectMetadata: ObjectMetadata;
  argumentName: string;
}): FieldMetadata | undefined =>
  objectMetadata.fieldsList.find(
    (field) =>
      isDefined(field.relation) &&
      field.relation.type === 'MANY_TO_ONE' &&
      computeRelationGqlFieldJoinColumnName({ name: field.name }) ===
        argumentName,
  );
