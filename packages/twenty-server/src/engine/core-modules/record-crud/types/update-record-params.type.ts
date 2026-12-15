import { type RecordCrudExecutionContext } from './record-crud-execution-context.type';
import { type UpdateRecordInput } from './record-crud-input.type';

export type UpdateRecordParams = UpdateRecordInput & RecordCrudExecutionContext;
