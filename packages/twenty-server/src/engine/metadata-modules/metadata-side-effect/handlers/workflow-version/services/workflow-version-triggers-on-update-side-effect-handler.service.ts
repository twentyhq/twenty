import { Injectable } from '@nestjs/common';

import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class WorkflowVersionTriggersOnUpdateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'update',
    metadataName: 'workflowVersion',
    name: 'workflowVersionTriggersOnUpdate',
    description:
      'When a workflow version changes status, or the trigger of an active version changes, create, update and delete the trigger row of its workflow to match its active version. Any other update leaves it untouched.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatWorkflowVersion,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'workflowVersion'>): MetadataSideEffectResult {
    const existingWorkflowVersion =
      relatedFlatEntityMaps.flatWorkflowVersionMaps.byUniversalIdentifier[
        universalFlatWorkflowVersion.universalIdentifier
      ];

    const { coreWorkflowUniversalIdentifier } = universalFlatWorkflowVersion;

    const hasStatusChanged =
      existingWorkflowVersion?.status !== universalFlatWorkflowVersion.status;
    const hasActiveTriggerChanged =
      universalFlatWorkflowVersion.status === WorkflowVersionStatus.ACTIVE &&
      !fastDeepEqual(
        existingWorkflowVersion?.triggers,
        universalFlatWorkflowVersion.triggers,
      );

    if (
      !isDefined(coreWorkflowUniversalIdentifier) ||
      (!hasStatusChanged && !hasActiveTriggerChanged)
    ) {
      return { status: 'noop' };
    }

    return buildWorkflowTriggerSideEffects({
      workflowUniversalIdentifier: coreWorkflowUniversalIdentifier,
      allFlatEntityOperationRecordByMetadataName,
      relatedFlatEntityMaps,
    });
  }
}
