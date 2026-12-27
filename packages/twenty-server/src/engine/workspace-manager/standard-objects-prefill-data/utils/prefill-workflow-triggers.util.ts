import { type Logger } from '@nestjs/common';

import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import { getWorkflowPrefillIds } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-workflows.util';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

// Prefilled workflows are inserted active without a migration, so no side effect publishes their trigger rows
export const prefillWorkflowTriggers = async ({
  workspaceId,
  applicationService,
  flatEntityMapsCacheService,
  workspaceMigrationValidateBuildAndRunService,
  logger,
}: {
  workspaceId: string;
  applicationService: ApplicationService;
  flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService;
  workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService;
  logger: Pick<Logger, 'warn'>;
}): Promise<void> => {
  const { workspaceCustomFlatApplication } =
    await applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
      { workspaceId },
    );

  const relatedFlatEntityMaps =
    await flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps({
      workspaceId,
      flatMapsKeys: [
        'flatWorkflowMaps',
        'flatWorkflowVersionMaps',
        'flatTriggerMaps',
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
        'flatEventMetadataMaps',
      ],
    });

  const {
    quickLeadWorkflowUniversalIdentifier,
    createCompanyWorkflowUniversalIdentifier,
  } = getWorkflowPrefillIds(workspaceId);

  for (const workflowUniversalIdentifier of [
    quickLeadWorkflowUniversalIdentifier,
    createCompanyWorkflowUniversalIdentifier,
  ]) {
    const sideEffects = buildWorkflowTriggerSideEffects({
      workflowUniversalIdentifier,
      allFlatEntityOperationRecordByMetadataName: {},
      relatedFlatEntityMaps,
      logger,
    });

    if (sideEffects.status !== 'success') {
      continue;
    }

    const {
      flatEntityToCreate = {},
      flatEntityToUpdate = {},
      flatEntityToDelete = {},
    } = sideEffects.operations.trigger ?? {};

    const result =
      await workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigrationFromRecord(
        {
          allFlatEntityOperationRecordByMetadataName: {
            trigger: {
              flatEntityToCreate,
              flatEntityToUpdate,
              flatEntityToDelete,
            },
          },
          workspaceId,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (result.status === 'fail') {
      throw new Error(
        `Failed to publish the trigger of prefilled workflow ${workflowUniversalIdentifier} for workspace ${workspaceId}: ${JSON.stringify(result, null, 2)}`,
      );
    }
  }
};
