import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { IS_WORKFLOW_TRIGGER_ROW_REQUIRED_FOR_ACTIVATION } from 'src/engine/metadata-modules/flat-trigger/constants/is-workflow-trigger-row-required-for-activation.constant';
import { deriveUniversalFlatTriggersFromWorkflowVersion } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-workflow-version.util';
import { describeWorkflowTriggerDerivationFailure } from 'src/engine/metadata-modules/flat-trigger/utils/describe-workflow-trigger-derivation-failure.util';
import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';
import { applyPendingFlatEntityOperations } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/apply-pending-flat-entity-operations.util';
import { buildFlatTriggerDerivationLookupForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-flat-trigger-derivation-lookup-for-side-effect.util';
import { resolveFlatEntityAfterStateForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/resolve-flat-entity-after-state-for-side-effect.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import { isWorkflowAutomatedTrigger } from 'src/engine/metadata-modules/flat-trigger/utils/is-workflow-automated-trigger.util';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';

export const buildWorkflowTriggerSideEffects = ({
  workflowUniversalIdentifier,
  managedUniversalFlatWorkflowVersion,
  allFlatEntityOperationRecordByMetadataName,
  relatedFlatEntityMaps,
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

  if (!isDefined(failure)) {
    return buildTriggerCompanionSideEffects({
      derivedFlatTriggers: universalFlatTriggers,
      existingFlatTriggers,
    });
  }

  const storedActiveFlatWorkflowVersion =
    relatedFlatEntityMaps.flatWorkflowVersionMaps.byUniversalIdentifier[
      activeUniversalFlatWorkflowVersion.universalIdentifier
    ];
  const trigger = activeUniversalFlatWorkflowVersion.triggers?.[0];

  // An already active version keeps its rows: the upgrade may have converted a filter that activation now refuses
  if (
    (storedActiveFlatWorkflowVersion?.status === WorkflowVersionStatus.ACTIVE &&
      fastDeepEqual(
        storedActiveFlatWorkflowVersion.triggers,
        activeUniversalFlatWorkflowVersion.triggers,
      )) ||
    !isDefined(trigger) ||
    !isWorkflowAutomatedTrigger(trigger)
  ) {
    return { status: 'noop' };
  }

  const problems = describeWorkflowTriggerDerivationFailure({
    failure,
    trigger,
  });

  if (IS_WORKFLOW_TRIGGER_ROW_REQUIRED_FOR_ACTIVATION) {
    return {
      status: 'fail',
      type: isDefined(storedActiveFlatWorkflowVersion) ? 'update' : 'create',
      metadataName: 'workflowVersion',
      flatEntityMinimalInformation: {
        universalIdentifier:
          activeUniversalFlatWorkflowVersion.universalIdentifier,
      },
      errors: problems.map(({ message, userFriendlyMessage }) => ({
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message,
        userFriendlyMessage,
      })),
    };
  }

  return {
    ...buildTriggerCompanionSideEffects({
      derivedFlatTriggers: [],
      existingFlatTriggers,
    }),
    warnings: [
      {
        metadataName: 'workflowVersion',
        universalIdentifier:
          activeUniversalFlatWorkflowVersion.universalIdentifier,
        message: `Trigger of workflow ${workflowUniversalIdentifier} is not published as a row (${failure.reason}): ${problems
          .map(({ message }) => message)
          .join(' ')}`,
      },
    ],
  };
};
