import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteViewFieldGroupAction,
  UniversalDeleteViewFieldGroupAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field-group/types/workspace-migration-view-field-group-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteViewFieldGroupActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'viewFieldGroup',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteViewFieldGroupAction>,
  ): Promise<FlatDeleteViewFieldGroupAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
