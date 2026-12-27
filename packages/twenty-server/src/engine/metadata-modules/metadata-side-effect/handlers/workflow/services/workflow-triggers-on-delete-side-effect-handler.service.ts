import { Injectable, Logger } from '@nestjs/common';

import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class WorkflowTriggersOnDeleteSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'delete',
    metadataName: 'workflow',
    name: 'workflowTriggersOnDelete',
    description:
      'Delete the trigger rows of a deleted workflow, so the migration and its events account for them instead of leaving them to the database cascade.',
  },
) {
  private readonly logger = new Logger(
    WorkflowTriggersOnDeleteSideEffectHandlerService.name,
  );

  buildSideEffects({
    flatEntity: universalFlatWorkflow,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'workflow'>): MetadataSideEffectResult {
    return buildWorkflowTriggerSideEffects({
      workflowUniversalIdentifier: universalFlatWorkflow.universalIdentifier,
      allFlatEntityOperationRecordByMetadataName,
      relatedFlatEntityMaps,
      logger: this.logger,
    });
  }
}
