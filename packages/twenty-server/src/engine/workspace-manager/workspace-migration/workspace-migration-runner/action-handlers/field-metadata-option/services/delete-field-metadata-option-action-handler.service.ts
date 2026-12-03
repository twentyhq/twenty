import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteFieldMetadataOptionAction,
  UniversalDeleteFieldMetadataOptionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field-metadata-option/types/workspace-migration-field-metadata-option-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteFieldMetadataOptionActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'fieldMetadataOption',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteFieldMetadataOptionAction>,
  ): Promise<FlatDeleteFieldMetadataOptionAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
