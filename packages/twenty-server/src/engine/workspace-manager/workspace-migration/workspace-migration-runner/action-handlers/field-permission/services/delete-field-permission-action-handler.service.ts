import { Injectable } from '@nestjs/common';

import {
  FlatDeleteFieldPermissionAction,
  UniversalDeleteFieldPermissionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field-permission/types/workspace-migration-field-permission-action.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteFieldPermissionActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'fieldPermission',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteFieldPermissionAction>,
  ): Promise<FlatDeleteFieldPermissionAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
