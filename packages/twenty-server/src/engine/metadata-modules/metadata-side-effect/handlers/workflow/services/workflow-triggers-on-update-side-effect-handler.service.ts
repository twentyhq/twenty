import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class WorkflowTriggersOnUpdateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'update',
    metadataName: 'workflow',
    name: 'workflowTriggersOnUpdate',
    description:
      'Keep the trigger row of an application workflow equal to the automated trigger of the version it carries.',
  },
) {
  private readonly logger = new Logger(
    WorkflowTriggersOnUpdateSideEffectHandlerService.name,
  );

  buildSideEffects({
    flatEntity: universalFlatWorkflow,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'workflow'>): MetadataSideEffectResult {
    const managedUniversalFlatWorkflowVersion =
      universalFlatWorkflow.flatUniversalWorkflowVersion;

    // Only an application workflow carries its version; any other version publishes its trigger itself
    if (!isDefined(managedUniversalFlatWorkflowVersion)) {
      return { status: 'noop' };
    }

    return buildWorkflowTriggerSideEffects({
      workflowUniversalIdentifier: universalFlatWorkflow.universalIdentifier,
      managedUniversalFlatWorkflowVersion,
      allFlatEntityOperationRecordByMetadataName,
      relatedFlatEntityMaps,
      logger: this.logger,
    });
  }
}
