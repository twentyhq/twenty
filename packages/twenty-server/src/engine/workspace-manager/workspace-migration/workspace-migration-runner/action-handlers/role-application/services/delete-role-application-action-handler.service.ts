import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import {
  FlatDeleteRoleApplicationAction,
  UniversalDeleteRoleApplicationAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-application/types/workspace-migration-role-application-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteRoleApplicationActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'roleApplication',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteRoleApplicationAction>,
  ): Promise<FlatDeleteRoleApplicationAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeleteRoleApplicationAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;

    const roleApplicationRepository =
      queryRunner.manager.getRepository<RoleApplicationEntity>(
        RoleApplicationEntity,
      );

    await roleApplicationRepository.delete({
      id: flatAction.entityId,
      workspaceId,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatDeleteRoleApplicationAction>,
  ): Promise<void> {
    return;
  }
}
