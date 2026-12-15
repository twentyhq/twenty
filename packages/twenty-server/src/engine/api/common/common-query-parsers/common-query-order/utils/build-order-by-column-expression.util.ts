import { TEXT_SORT_LOCALE } from 'twenty-shared/constants';
import { FieldMetadataType } from 'twenty-shared/types';

// An ICU collation, so text order does not depend on the database default collation and the frontend cache
// can reproduce it with compareTextValues. Keyset cursors compare with the same collation
export const TEXT_ORDER_BY_COLLATION = `${TEXT_SORT_LOCALE}-x-icu`;

// Select columns are Postgres enums kept in option position order, so they sort natively like filters and cursors compare them
export const getOrderByCollation = (
  fieldType: FieldMetadataType,
): string | undefined => {
  return fieldType === FieldMetadataType.TEXT
    ? TEXT_ORDER_BY_COLLATION
    : undefined;
};

// Returns unquoted column expression for TypeORM's orderBy (e.g., "company.name")
// Quoting and the COLLATE clause are added when the ORDER BY is rendered
export const buildOrderByColumnExpression = (
  prefix: string,
  columnName: string,
): string => {
  return `${prefix}.${columnName}`;
};
