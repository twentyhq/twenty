import {
  DATABASE_CRUD_OPERATIONS,
  type DatabaseCrudOperation,
} from '../constants/database-crud-operation.const';

export const isDatabaseCrudOperation = (
  value: unknown,
): value is DatabaseCrudOperation =>
  typeof value === 'string' &&
  (DATABASE_CRUD_OPERATIONS as readonly string[]).includes(value);
