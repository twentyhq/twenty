import { type DatabaseCrudOperation } from 'twenty-shared/ai';

export type RecordToolOperation = {
  operation: DatabaseCrudOperation;
  objectName: string;
};
