import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { LoggerService } from 'src/engine/core-modules/logger/logger.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { EMPTY_ORCHESTRATOR_FAILURE_REPORT } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-failure-report.constant';
import {
  type OrchestratorActionsReport,
  type OrchestratorFailureReport,
  type WorkspaceMigrationOrchestratorBuildArgs,
  type WorkspaceMigrationOrchestratorFailedResult,
  type WorkspaceMigrationOrchestratorSuccessfulResult,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { aggregateOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-orchestrator-actions-report.util';
import { computeOrderedMigrationActions } from 'src/engine/workspace-manager/workspace-migration/utils/compute-ordered-migration-actions.util';
import { computeSearchVectorRebuildTargetUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/utils/compute-search-vector-rebuild-target-universal-identifiers.util';
import { crossEntityTransversalValidation } from 'src/engine/workspace-manager/workspace-migration/utils/cross-entity-transversal-validation.util';
import { mergeOrchestratorFailureReports } from 'src/engine/workspace-manager/workspace-migration/utils/merge-orchestrator-failure-reports.util';
import { FLAT_ENTITY_VALIDATOR_BY_METADATA_NAME } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/flat-entity-validator-by-metadata-name.constant';
import { WorkspaceEntityMigrationBuilder } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/services/workspace-entity-migration-builder.service';

type FromToMetadataUniversalFlatEntityMaps<T extends AllMetadataName> = {
  from: MetadataUniversalFlatEntityMaps<T>;
  to: MetadataUniversalFlatEntityMaps<T>;
};

type EntityActionsBuilderRunContext = {
  additionalCacheDataMaps: WorkspaceMigrationOrchestratorBuildArgs['additionalCacheDataMaps'];
  buildOptions: WorkspaceMigrationOrchestratorBuildArgs['buildOptions'];
  fromToAllFlatEntityMaps: WorkspaceMigrationOrchestratorBuildArgs['fromToAllFlatEntityMaps'];
  optimisticAllFlatEntityMaps: AllUniversalFlatEntityMaps;
  orchestratorActionsReport: OrchestratorActionsReport;
  orchestratorFailureReport: OrchestratorFailureReport;
  workspaceId: string;
};

const METADATA_NAMES_IN_EXECUTION_ORDER = Object.keys(
  FLAT_ENTITY_VALIDATOR_BY_METADATA_NAME,
) as AllMetadataName[];

@Injectable()
export class WorkspaceMigrationBuildOrchestratorService {
  constructor(
    private readonly moduleRef: ModuleRef,
    private readonly logger: LoggerService,
    private readonly metricsService: MetricsService,
  ) {}

  private async validateAndBuildEntityActions<T extends AllMetadataName>(
    metadataName: T,
    {
      additionalCacheDataMaps,
      buildOptions,
      fromToAllFlatEntityMaps,
      optimisticAllFlatEntityMaps,
      orchestratorActionsReport,
      orchestratorFailureReport,
      workspaceId,
    }: EntityActionsBuilderRunContext,
  ): Promise<void> {
    const flatEntityMapsKey = getMetadataFlatEntityMapsKey(metadataName);
    const fromToFlatEntityMaps = fromToAllFlatEntityMaps[flatEntityMapsKey] as
      | FromToMetadataUniversalFlatEntityMaps<T>
      | undefined;

    if (!isDefined(fromToFlatEntityMaps)) {
      return;
    }

    const result = await new WorkspaceEntityMigrationBuilder<T>({
      metadataName,
      validator: this.moduleRef.get(
        FLAT_ENTITY_VALIDATOR_BY_METADATA_NAME[metadataName],
        { strict: false },
      ),
      logger: this.logger,
      metricsService: this.metricsService,
    }).validateAndBuild({
      additionalCacheDataMaps,
      buildOptions,
      dependencyOptimisticFlatEntityMaps: optimisticAllFlatEntityMaps,
      failedUniversalIdentifiers: new Set(
        Object.values(orchestratorFailureReport)
          .flat()
          .map(
            ({ flatEntityMinimalInformation }) =>
              flatEntityMinimalInformation.universalIdentifier,
          )
          .filter(isDefined),
      ),
      from: fromToFlatEntityMaps.from,
      to: fromToFlatEntityMaps.to,
      workspaceId,
    });

    if (result.status === 'fail') {
      orchestratorFailureReport[metadataName].push(...result.errors);
    } else {
      // TS cannot narrow OrchestratorActionsReport[T] when assigning through a generic mapped-type key
      orchestratorActionsReport[metadataName] =
        result.actions as OrchestratorActionsReport[T];
    }
  }

  private setupOptimisticCache({
    fromToAllFlatEntityMaps,
    dependencyAllFlatEntityMaps,
  }: Pick<
    WorkspaceMigrationOrchestratorBuildArgs,
    'fromToAllFlatEntityMaps' | 'dependencyAllFlatEntityMaps'
  >): AllUniversalFlatEntityMaps {
    if (isDefined(dependencyAllFlatEntityMaps)) {
      return {
        ...createEmptyAllFlatEntityMaps(),
        ...dependencyAllFlatEntityMaps,
      };
    }
    const allFromToFlatEntityMapsKeys = Object.keys(
      fromToAllFlatEntityMaps,
    ) as (keyof AllUniversalFlatEntityMaps)[];

    return allFromToFlatEntityMapsKeys.reduce<AllUniversalFlatEntityMaps>(
      (allFlatEntityMaps, currFlatMaps) => {
        const fromToOccurrence = fromToAllFlatEntityMaps[currFlatMaps];

        if (!isDefined(fromToOccurrence)) {
          return allFlatEntityMaps;
        }

        return {
          ...allFlatEntityMaps,
          [currFlatMaps]: fromToOccurrence.from,
        };
      },
      {
        ...createEmptyAllFlatEntityMaps(),
      },
    );
  }

  public async buildWorkspaceMigration({
    workspaceId,
    buildOptions,
    fromToAllFlatEntityMaps,
    dependencyAllFlatEntityMaps,
    workspaceAllFlatEntityMaps,
    additionalCacheDataMaps,
  }: WorkspaceMigrationOrchestratorBuildArgs): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | WorkspaceMigrationOrchestratorSuccessfulResult
  > {
    const orchestratorActionsReport = structuredClone({
      ...createEmptyOrchestratorActionsReport(),
    });

    const orchestratorFailureReport = structuredClone(
      EMPTY_ORCHESTRATOR_FAILURE_REPORT(),
    );

    const optimisticAllFlatEntityMaps = this.setupOptimisticCache({
      fromToAllFlatEntityMaps,
      dependencyAllFlatEntityMaps,
    });

    const runContext: EntityActionsBuilderRunContext = {
      additionalCacheDataMaps,
      buildOptions,
      fromToAllFlatEntityMaps,
      optimisticAllFlatEntityMaps,
      orchestratorActionsReport,
      orchestratorFailureReport,
      workspaceId,
    };

    for (const metadataName of METADATA_NAMES_IN_EXECUTION_ORDER) {
      await this.validateAndBuildEntityActions(metadataName, runContext);
    }

    const crossEntityFailureReport = crossEntityTransversalValidation({
      optimisticUniversalFlatMaps: optimisticAllFlatEntityMaps,
      orchestratorActionsReport,
      fromFlatFieldMetadataMaps:
        fromToAllFlatEntityMaps.flatFieldMetadataMaps?.from,
      fromFlatFieldMetadataOptionMaps:
        fromToAllFlatEntityMaps.flatFieldMetadataOptionMaps?.from,
      workspaceFlatIndexMaps: workspaceAllFlatEntityMaps?.flatIndexMaps,
      buildOptions,
    });

    mergeOrchestratorFailureReports({
      target: orchestratorFailureReport,
      source: crossEntityFailureReport,
    });

    const allErrors = Object.values(orchestratorFailureReport);

    if (allErrors.some((report) => report.length > 0)) {
      return {
        status: 'fail',
        report: orchestratorFailureReport,
      };
    }

    const searchVectorUniversalIdentifiersToRebuild =
      computeSearchVectorRebuildTargetUniversalIdentifiers({
        orchestratorActionsReport,
        fromFlatSearchFieldMetadataMaps:
          fromToAllFlatEntityMaps.flatSearchFieldMetadataMaps?.from,
        toFlatSearchFieldMetadataMaps:
          optimisticAllFlatEntityMaps.flatSearchFieldMetadataMaps,
        toFlatFieldMetadataMaps:
          optimisticAllFlatEntityMaps.flatFieldMetadataMaps,
      });

    const { aggregatedOrchestratorActionsReport } =
      aggregateOrchestratorActionsReport({
        orchestratorActionsReport,
        flatFieldMetadataMaps:
          optimisticAllFlatEntityMaps.flatFieldMetadataMaps,
        searchVectorUniversalIdentifiersToRebuild,
      });

    return {
      status: 'success',
      workspaceMigration: {
        applicationUniversalIdentifier:
          buildOptions.applicationUniversalIdentifier,
        actions: computeOrderedMigrationActions(
          aggregatedOrchestratorActionsReport,
        ),
      },
    };
  }
}
