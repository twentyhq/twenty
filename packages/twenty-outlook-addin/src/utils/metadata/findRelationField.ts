import { doNotTranslate } from '../../shared/utils/doNotTranslate';
import {
  type FieldMetadata,
  type ObjectMetadata,
} from '../../types/ObjectMetadata';

// Relations are written through their join column, such as companyId for the company relation
export const findRelationField = (
  objectMetadata: ObjectMetadata,
  argumentName: string,
): FieldMetadata | undefined =>
  objectMetadata.fieldsList.find(
    (field) =>
      field.relation !== null &&
      (field.settings?.joinColumnName ?? doNotTranslate(`${field.name}Id`)) ===
        argumentName,
  );
