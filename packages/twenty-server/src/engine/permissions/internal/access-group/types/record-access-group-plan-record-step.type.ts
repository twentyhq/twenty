/* @license Enterprise */

import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';

export type RecordAccessGroupPlanRecordStep = Extract<
  RecordAccessGroupPlanStep,
  { type: 'record' }
>;
