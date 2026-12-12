/* @license Enterprise */

import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

export type RecordAccessGroupPlanStep =
  DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>['steps'][number];
