import {
  DATABASE_CRUD_OPERATIONS,
  type DatabaseCrudOperation,
} from '../constants/database-crud-operation.const';

export const isDatabaseCrudOperation = (
  value: unknown,
): value is DatabaseCrudOperation =>
  DATABASE_CRUD_OPERATIONS.some((operation) => operation === value);
