import { type Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { deriveUniversalFlatTriggersFromWorkflowVersion } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-workflow-version.util';
import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';
import { applyPendingFlatEntityOperations } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/apply-pending-flat-entity-operations.util';
import { buildFlatTriggerDerivationLookupForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-flat-trigger-derivation-lookup-for-side-effect.util';
import { resolveFlatEntityAfterStateForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/resolve-flat-entity-after-state-for-side-effect.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';

// Makes the trigger rows of a workflow equal to what its active version states once the migration is applied
export const buildWorkflowTriggerSideEffects = ({
  workflowUniversalIdentifier,
  managedUniversalFlatWorkflowVersion,
  allFlatEntityOperationRecordByMetadataName,
  relatedFlatEntityMaps,
  logger,
}: {
  workflowUniversalIdentifier: string;
  // The version an application workflow carries, which its own side effect writes in the same migration
  managedUniversalFlatWorkflowVersion?: UniversalFlatWorkflowVersion;
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  relatedFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    | 'flatWorkflowMaps'
    | 'flatWorkflowVersionMaps'
    | 'flatTriggerMaps'
    | 'flatObjectMetadataMaps'
    | 'flatFieldMetadataMaps'
    | 'flatEventMetadataMaps'
  >;
  logger: Pick<Logger, 'warn'>;
}): MetadataSideEffectResult => {
  const existingFlatTriggers = findFlatTriggersOfTarget({
    flatTriggerMaps: relatedFlatEntityMaps.flatTriggerMaps,
    targetUniversalForeignKey: 'workflowUniversalIdentifier',
    targetUniversalIdentifier: workflowUniversalIdentifier,
  });

  const universalFlatWorkflow = resolveFlatEntityAfterStateForSideEffect({
    universalIdentifier: workflowUniversalIdentifier,
    flatEntityOperations: allFlatEntityOperationRecordByMetadataName.workflow,
    existingFlatEntity:
      relatedFlatEntityMaps.flatWorkflowMaps.byUniversalIdentifier[
        workflowUniversalIdentifier
      ],
  });

  const activeUniversalFlatWorkflowVersion = [
    managedUniversalFlatWorkflowVersion,
    ...Object.values(
      applyPendingFlatEntityOperations<'workflowVersion'>({
        existingByUniversalIdentifier:
          relatedFlatEntityMaps.flatWorkflowVersionMaps.byUniversalIdentifier,
        pendingOperations:
          allFlatEntityOperationRecordByMetadataName.workflowVersion,
      }).byUniversalIdentifier,
    ).filter(
      (universalFlatWorkflowVersion) =>
        universalFlatWorkflowVersion?.universalIdentifier !==
        managedUniversalFlatWorkflowVersion?.universalIdentifier,
    ),
  ]
    .filter(isDefined)
    .find(
      ({ coreWorkflowUniversalIdentifier, status }) =>
        coreWorkflowUniversalIdentifier === workflowUniversalIdentifier &&
        status === WorkflowVersionStatus.ACTIVE,
    );

  // A deleted workflow, or one without an active version, keeps no trigger
  if (
    !isDefined(universalFlatWorkflow) ||
    !isDefined(activeUniversalFlatWorkflowVersion)
  ) {
    return buildTriggerCompanionSideEffects({
      derivedFlatTriggers: [],
      existingFlatTriggers,
    });
  }

  const { universalFlatTriggers, failure } =
    deriveUniversalFlatTriggersFromWorkflowVersion({
      universalFlatWorkflow,
      universalFlatWorkflowVersion: activeUniversalFlatWorkflowVersion,
      lookup: buildFlatTriggerDerivationLookupForSideEffect({
        relatedFlatEntityMaps,
        allFlatEntityOperationRecordByMetadataName,
      }),
    });

  if (isDefined(failure)) {
    logger.warn(
      `Workflow ${workflowUniversalIdentifier} gets no trigger row for its version ${activeUniversalFlatWorkflowVersion.universalIdentifier}: ${JSON.stringify(failure)}`,
    );
  }

  return buildTriggerCompanionSideEffects({
    derivedFlatTriggers: universalFlatTriggers,
    existingFlatTriggers,
  });
};
