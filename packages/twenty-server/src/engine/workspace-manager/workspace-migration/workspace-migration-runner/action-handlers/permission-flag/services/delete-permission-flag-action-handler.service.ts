import { Injectable } from '@nestjs/common';

import {
  type FlatDeletePermissionFlagAction,
  type UniversalDeletePermissionFlagAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/permission-flag/types/workspace-migration-permission-flag-action.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';
import { type WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeletePermissionFlagActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'permissionFlag',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeletePermissionFlagAction>,
  ): Promise<FlatDeletePermissionFlagAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
