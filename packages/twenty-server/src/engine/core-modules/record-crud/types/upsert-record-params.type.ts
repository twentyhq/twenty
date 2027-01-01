import { type ActorMetadata } from 'twenty-shared/types';

import { type RecordCrudExecutionContext } from './record-crud-execution-context.type';
import { type UpsertRecordInput } from './record-crud-input.type';

export type UpsertRecordParams = UpsertRecordInput &
  RecordCrudExecutionContext & {
    createdBy: ActorMetadata;
  };
