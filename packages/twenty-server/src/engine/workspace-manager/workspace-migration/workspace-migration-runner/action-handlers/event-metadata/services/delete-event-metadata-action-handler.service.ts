import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteEventMetadataAction,
  UniversalDeleteEventMetadataAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/event-metadata/types/workspace-migration-event-metadata-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteEventMetadataActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'eventMetadata',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteEventMetadataAction>,
  ): Promise<FlatDeleteEventMetadataAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
