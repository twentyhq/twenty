import { Injectable } from '@nestjs/common';

import { isUndefined } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { Equal, IsNull } from 'typeorm';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import {
  CoreWorkflowMetadataException,
  CoreWorkflowMetadataExceptionCode,
} from 'src/engine/core-modules/workflow/exceptions/core-workflow-metadata.exception';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdateWorkflowActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'workflow',
) {
  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<
      AllFlatWorkspaceMigrationAction<'update', 'workflow'>
    >,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId, allFlatEntityMaps } = context;
    const { entityId, update } = flatAction;

    if (isUndefined(update.isPrivate)) {
      await super.executeForMetadata(context);

      return;
    }

    const { createdByUserWorkspaceId } =
      findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: entityId,
        flatEntityMaps: allFlatEntityMaps.flatWorkflowMaps,
      });

    const workflowRepository =
      queryRunner.manager.getRepository<WorkflowEntity>(WorkflowEntity);

    const { affected } = await workflowRepository.update(
      {
        id: entityId,
        workspaceId,
        createdByUserWorkspaceId: isDefined(createdByUserWorkspaceId)
          ? Equal(createdByUserWorkspaceId)
          : IsNull(),
      },
      update,
    );

    if (affected === 0) {
      throw new CoreWorkflowMetadataException(
        `Workflow '${entityId}' is missing or was created by another member`,
        CoreWorkflowMetadataExceptionCode.WORKFLOW_OWNERSHIP_CONDITION_NOT_MET,
      );
    }
  }
}
