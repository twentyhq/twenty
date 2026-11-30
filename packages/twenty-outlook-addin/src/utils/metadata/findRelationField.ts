import { doNotTranslate } from '../../shared/utils/doNotTranslate';
import {
  type FieldMetadata,
  type ObjectMetadata,
} from '../../types/ObjectMetadata';
import { isDefined } from 'twenty-shared/utils';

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
      (field.settings?.joinColumnName ?? doNotTranslate(`${field.name}Id`)) ===
        argumentName,
  );
