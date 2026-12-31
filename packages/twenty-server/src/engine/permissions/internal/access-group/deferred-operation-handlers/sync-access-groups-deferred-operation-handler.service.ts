/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { RequestedAccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/requested-access-group-sync.service';
import { DeferredWorkspaceOperationHandlerDecorator } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/decorators/deferred-workspace-operation-handler.decorator';
import { type DeferredWorkspaceOperationHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/interfaces/deferred-workspace-operation-handler.interface';
import { type DeferredWorkspaceOperationOutcome } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-outcome.type';
import { type DeferredWorkspaceOperationExecutionArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-execution-args.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

@Injectable()
@DeferredWorkspaceOperationHandlerDecorator('sync_accessGroups')
export class SyncAccessGroupsDeferredOperationHandlerService implements DeferredWorkspaceOperationHandler<'sync_accessGroups'> {
  readonly metadataNamesToLoad = ['objectMetadata' as const];

  constructor(
    private readonly requestedAccessGroupSyncService: RequestedAccessGroupSyncService,
  ) {}

  async execute({
    workspaceId,
    payload,
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'sync_accessGroups'>
  >): Promise<DeferredWorkspaceOperationOutcome> {
    await this.requestedAccessGroupSyncService.syncRequestedAccessGroups({
      workspaceId,
      isRelatedRecordPathChanged: payload.isRelatedRecordPathChanged,
    });

    return 'completed';
  }
}
