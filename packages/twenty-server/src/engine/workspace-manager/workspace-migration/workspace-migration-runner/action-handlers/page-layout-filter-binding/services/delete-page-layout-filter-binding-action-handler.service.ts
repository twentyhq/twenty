import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeletePageLayoutFilterBindingAction,
  UniversalDeletePageLayoutFilterBindingAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter-binding/types/workspace-migration-page-layout-filter-binding-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeletePageLayoutFilterBindingActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'pageLayoutFilterBinding',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeletePageLayoutFilterBindingAction>,
  ): Promise<FlatDeletePageLayoutFilterBindingAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
