import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteTimelineActivityTypeAction,
  UniversalDeleteTimelineActivityTypeAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/timeline-activity-type/types/workspace-migration-timeline-activity-type-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteTimelineActivityTypeActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'timelineActivityType',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteTimelineActivityTypeAction>,
  ): Promise<FlatDeleteTimelineActivityTypeAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
