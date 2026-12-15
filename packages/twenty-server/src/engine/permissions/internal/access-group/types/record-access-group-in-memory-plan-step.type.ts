/* @license Enterprise */

import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';

export type RecordAccessGroupInMemoryPlanStep =
  RecordAccessGroupPlanRecordStep & {
    writtenRecords?: {
      recordsBefore: Record<string, unknown>[];
      updatedColumnNames?: string[];
    };
  };
