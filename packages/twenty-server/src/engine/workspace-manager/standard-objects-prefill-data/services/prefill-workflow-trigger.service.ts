import { Injectable, Logger } from '@nestjs/common';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import { getWorkflowPrefillIds } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-workflows.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class PrefillWorkflowTriggerService {
  private readonly logger = new Logger(PrefillWorkflowTriggerService.name);

  constructor(
    private readonly applicationService: ApplicationService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  // Prefilled workflows are inserted active without a migration, so no side effect publishes their trigger rows
  async publishPrefilledWorkflowTriggers({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const relatedFlatEntityMaps =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatWorkflowMaps',
            'flatWorkflowVersionMaps',
            'flatTriggerMaps',
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatEventMetadataMaps',
          ],
        },
      );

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
      });

      if (sideEffects.status === 'fail') {
        this.logger.error(
          `Trigger of prefilled workflow ${workflowUniversalIdentifier} was not published for workspace ${workspaceId}, workflow version ${sideEffects.flatEntityMinimalInformation.universalIdentifier}: ${sideEffects.errors.map(({ message }) => message).join(', ')}`,
        );
        continue;
      }

      for (const { universalIdentifier, message } of sideEffects.warnings ??
        []) {
        this.logger.warn(
          `Workspace ${workspaceId}, workflow version ${universalIdentifier}: ${message}`,
        );
      }

      if (sideEffects.status !== 'success') {
        continue;
      }

      const {
        flatEntityToCreate = {},
        flatEntityToUpdate = {},
        flatEntityToDelete = {},
      } = sideEffects.operations.trigger ?? {};

      const result =
        await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigrationFromRecord(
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
        throw new WorkspaceMigrationBuilderException(
          result,
          `Failed to publish the trigger of prefilled workflow ${workflowUniversalIdentifier} for workspace ${workspaceId}`,
        );
      }
    }
  }
}
