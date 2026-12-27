import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class WorkflowTriggersOnCreateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'create',
    metadataName: 'workflow',
    name: 'workflowTriggersOnCreate',
    description:
      'Publish the automated trigger of the version an application workflow carries as the trigger row of the workflow.',
  },
) {
  private readonly logger = new Logger(
    WorkflowTriggersOnCreateSideEffectHandlerService.name,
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
