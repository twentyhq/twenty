/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteRelatedRecordPathAction,
  UniversalDeleteRelatedRecordPathAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/related-record-path/types/workspace-migration-related-record-path-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteRelatedRecordPathActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'relatedRecordPath',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteRelatedRecordPathAction>,
  ): Promise<FlatDeleteRelatedRecordPathAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
