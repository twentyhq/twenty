import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { type StepFilterRecordSnapshotName } from '@/workflow/step-filter-expression/internal/StepFilterRecordSnapshotName';
import { type StepFilterRecordSnapshotRead } from '@/workflow/step-filter-expression/internal/StepFilterRecordSnapshotRead';

export type StepFilterRecordFieldRead = {
  snapshotName: StepFilterRecordSnapshotName;
  snapshotRead: StepFilterRecordSnapshotRead;
  fieldPath: string[];
  fields: ExpressionFieldDescriptor[];
};
