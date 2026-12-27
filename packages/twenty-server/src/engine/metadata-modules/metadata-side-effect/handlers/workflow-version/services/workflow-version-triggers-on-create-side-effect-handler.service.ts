import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class WorkflowVersionTriggersOnCreateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'create',
    metadataName: 'workflowVersion',
    name: 'workflowVersionTriggersOnCreate',
    description:
      'Publish the automated trigger of a workflow version created active as the trigger row of its workflow.',
  },
) {
  private readonly logger = new Logger(
    WorkflowVersionTriggersOnCreateSideEffectHandlerService.name,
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
