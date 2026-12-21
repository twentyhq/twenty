import { FieldMetadataType } from 'twenty-shared/types';

// Select columns are Postgres enums kept in option position order, so they sort natively like filters and cursors compare them
export const shouldUseCaseInsensitiveOrder = (
  fieldType: FieldMetadataType,
): boolean => {
  return fieldType === FieldMetadataType.TEXT;
};

// Returns unquoted column expression for TypeORM's orderBy (e.g., "company.name")
// Quoting and LOWER() wrapping is handled in getOrderByRawSQL
export const buildOrderByColumnExpression = (
  prefix: string,
  columnName: string,
): string => {
  return `${prefix}.${columnName}`;
};
