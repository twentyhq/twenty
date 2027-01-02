import type { Leaf, RecordNode } from 'twenty-shared/workflow';

export type WaitForEventOutputSchema = {
  record: RecordNode;
  recordId: Leaf;
  before?: RecordNode;
  updatedFields?: Leaf;
  hasTimedOut: Leaf;
};
