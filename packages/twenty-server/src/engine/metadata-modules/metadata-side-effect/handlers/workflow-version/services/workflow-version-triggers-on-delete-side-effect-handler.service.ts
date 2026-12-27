import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class WorkflowVersionTriggersOnDeleteSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'delete',
    metadataName: 'workflowVersion',
    name: 'workflowVersionTriggersOnDelete',
    description:
      'Delete the trigger row of a workflow whose active version is deleted.',
  },
) {
  private readonly logger = new Logger(
    WorkflowVersionTriggersOnDeleteSideEffectHandlerService.name,
  );

  buildSideEffects({
    flatEntity: { coreWorkflowUniversalIdentifier },
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'workflowVersion'>): MetadataSideEffectResult {
    if (!isDefined(coreWorkflowUniversalIdentifier)) {
      return { status: 'noop' };
    }

    return buildWorkflowTriggerSideEffects({
      workflowUniversalIdentifier: coreWorkflowUniversalIdentifier,
      allFlatEntityOperationRecordByMetadataName,
      relatedFlatEntityMaps,
      logger: this.logger,
    });
  }
}
