/* @license Enterprise */

import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';

export type ObjectAccessGroupComputePlanStep = Extract<
  AccessGroupComputePlanStep,
  { type: 'object' }
>;
