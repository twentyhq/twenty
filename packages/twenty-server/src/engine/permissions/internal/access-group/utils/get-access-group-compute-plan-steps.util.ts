/* @license Enterprise */

import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

export const getAccessGroupComputePlanSteps = (
  payload: DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>,
): AccessGroupComputePlanStep[] =>
  'steps' in payload
    ? payload.steps
    : payload.objectComputes.map((step) => ({ type: 'object', ...step }));
