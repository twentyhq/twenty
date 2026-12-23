import { type CreateRecordExecutionContext } from './create-record-execution-context.type';
import { type UpsertRecordInput } from './record-crud-input.type';

export type UpsertRecordParams = UpsertRecordInput &
  CreateRecordExecutionContext;
