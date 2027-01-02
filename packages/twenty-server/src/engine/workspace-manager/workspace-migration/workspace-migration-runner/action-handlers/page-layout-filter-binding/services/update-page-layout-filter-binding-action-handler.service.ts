import { Injectable } from '@nestjs/common';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { PageLayoutFilterBindingEntity } from 'src/engine/metadata-modules/page-layout-filter-binding/entities/page-layout-filter-binding.entity';
import {
  WorkspaceMigrationActionExecutionException,
  WorkspaceMigrationActionExecutionExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-action-execution.exception';
import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdatePageLayoutFilterBindingActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'pageLayoutFilterBinding',
) {
  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<
      AllFlatWorkspaceMigrationAction<'update', 'pageLayoutFilterBinding'>
    >,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;
    const { entityId, update } = flatAction;

    const pageLayoutFilterBindingRepository =
      queryRunner.manager.getRepository<PageLayoutFilterBindingEntity>(
        PageLayoutFilterBindingEntity,
      );

    const { affected } = await pageLayoutFilterBindingRepository.update(
      { id: entityId, workspaceId },
      update,
    );

    if (affected === 0) {
      throw new WorkspaceMigrationActionExecutionException({
        code: WorkspaceMigrationActionExecutionExceptionCode.FLAT_ENTITY_NOT_FOUND,
        message: `Filter binding ${entityId} was removed before it could be updated`,
      });
    }
  }
}
