/* @license Enterprise */

import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

export type AccessGroupComputePlanStep = Extract<
  DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>,
  { steps: unknown }
>['steps'][number];
