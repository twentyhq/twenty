import { Injectable } from '@nestjs/common';

import {
  ALL_METADATA_NAME,
  AllMetadataName,
  WorkspaceMigrationV2ExceptionCode,
} from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getRequestedRoleByEditableGrant } from 'src/engine/core-modules/application/application-grant-role/utils/get-requested-role-by-editable-grant.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { LoggerService } from 'src/engine/core-modules/logger/logger.service';
import { WORKSPACE_MIGRATION_ACTION_COUNT_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/workspace-migration-action-count-bucket-boundaries.constant';
import { WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/workspace-migration-duration-ms-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { AllFlatEntityOperationByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { getFlatEntityMapsExceptionContext } from 'src/engine/metadata-modules/flat-entity/utils/get-flat-entity-maps-exception-context.util';
import { transpileFlatEntityOperationArrayToRecord } from 'src/engine/metadata-modules/flat-entity/utils/transpile-flat-entity-operation-array-to-record.util';
import { type MetadataSideEffectWarning } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { MetadataSideEffectEngineService } from 'src/engine/metadata-modules/metadata-side-effect/services/metadata-side-effect-engine.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { MetadataEventEmitter } from 'src/engine/subscriptions/metadata-event/metadata-event-emitter';
import { WorkspaceMigrationV2Exception } from 'src/engine/workspace-manager/workspace-migration.exception';
import {
  enrichCreateWorkspaceMigrationActionsWithIds,
  IdByUniversalIdentifierByMetadataName,
} from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { WorkspaceMigrationBuildOrchestratorService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-build-orchestrator.service';
import {
  FlatEntityMapsBundle,
  WorkspaceMigrationFlatEntityMapsService,
} from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-flat-entity-maps.service';
import {
  WorkspaceMigrationOrchestratorBuildArgs,
  WorkspaceMigrationOrchestratorFailedResult,
  WorkspaceMigrationOrchestratorSuccessfulResult,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type WorkspaceMigrationBuilderOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';
import { WorkspaceMigrationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/workspace-migration-runner.service';

type ValidateBuildAndRunWorkspaceMigrationFromMatriceArgs = {
  workspaceId: string;
  allFlatEntityOperationByMetadataName: AllFlatEntityOperationByMetadataName;
  isSystemBuild?: boolean;
  applicationUniversalIdentifier: string;
  authContext?: WorkspaceAuthContext;
  dryRun?: boolean;
  shouldDeferActions?: boolean;
};

type ValidateBuildAndRunWorkspaceMigrationFromRecordArgs = {
  workspaceId: string;
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  isSystemBuild?: boolean;
  applicationUniversalIdentifier: string;
  applicationDefaultRoleUniversalIdentifier?: string;
  isMarketplaceApplication?: boolean;
  excludedViewReferenceUniversalIdentifiers?: ReadonlySet<string>;
  prepareExpandedOperations?: (
    expandedOperationsToMutate: AllFlatEntityOperationRecordByMetadataName,
  ) => void;
  idByUniversalIdentifierByMetadataName?: IdByUniversalIdentifierByMetadataName;
  authContext?: WorkspaceAuthContext;
  dryRun?: boolean;
  shouldDeferActions?: boolean;
};

type ValidateBuildAndRunWorkspaceMigrationFromRecordInternalArgs =
  ValidateBuildAndRunWorkspaceMigrationFromRecordArgs & {
    // Skips the metadata side-effect engine (expandWithSideEffects) and applies the
    // matrix literally. Only the deprecated legacy path sets this to true.
    skipSideEffectExpandEngine: boolean;
  };

type ComputeAndRunWorkspaceMigrationFromResolvedOperationsArgs = {
  workspaceId: string;
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  isSystemBuild: boolean;
  applicationUniversalIdentifier: string;
  applicationDefaultRoleUniversalIdentifier?: string;
  isMarketplaceApplication?: boolean;
  excludedViewReferenceUniversalIdentifiers?: ReadonlySet<string>;
  providedIdByUniversalIdentifierByMetadataName?: IdByUniversalIdentifierByMetadataName;
  authContext?: WorkspaceAuthContext;
  cascadeDeletionParentByUniversalIdentifier: Record<string, string>;
  dryRun?: boolean;
  shouldDeferActions?: boolean;
  workspaceCustomApplicationUniversalIdentifier: string;
} & FlatEntityMapsBundle;

type ValidateBuildAndRunWorkspaceMigrationFromToArgs = Omit<
  WorkspaceMigrationOrchestratorBuildArgs,
  'buildOptions'
> & {
  buildOptions: WorkspaceMigrationBuilderOptions;
  idByUniversalIdentifierByMetadataName?: IdByUniversalIdentifierByMetadataName;
  dryRun?: boolean;
  shouldDeferActions?: boolean;
};

@Injectable()
export class WorkspaceMigrationValidateBuildAndRunService {
  private readonly isDebugEnabled: boolean;

  constructor(
    private readonly workspaceMigrationRunnerService: WorkspaceMigrationRunnerService,
    private readonly workspaceMigrationBuildOrchestratorService: WorkspaceMigrationBuildOrchestratorService,
    private readonly workspaceMigrationFlatEntityMapsService: WorkspaceMigrationFlatEntityMapsService,
    private readonly metadataEventEmitter: MetadataEventEmitter,
    private readonly metadataSideEffectEngineService: MetadataSideEffectEngineService,
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    twentyConfigService: TwentyConfigService,
  ) {
    const logLevels = twentyConfigService.get('LOG_LEVELS');

    this.isDebugEnabled = logLevels.includes('debug');
  }

  public async validateBuildAndRunWorkspaceMigrationFromTo(
    args: ValidateBuildAndRunWorkspaceMigrationFromToArgs,
  ): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | (WorkspaceMigrationOrchestratorSuccessfulResult & {
        hasSchemaMetadataChanged: boolean;
      })
  > {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId: args.workspaceId },
      );

    return await this.buildAndRunWorkspaceMigrationFromTo({
      ...args,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });
  }

  private async findRequestedRoleByEditableGrant({
    workspaceId,
    workspaceCustomApplicationUniversalIdentifier,
  }: {
    workspaceId: string;
    workspaceCustomApplicationUniversalIdentifier: string;
  }): Promise<Partial<Record<string, string>>> {
    const { featureFlagsMap, flatApplicationMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'featureFlagsMap',
        'flatApplicationMaps',
        'flatRoleMaps',
      ]);

    return featureFlagsMap[FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED]
      ? getRequestedRoleByEditableGrant({
          flatApplicationMaps,
          flatRoleMaps,
          workspaceCustomApplicationUniversalIdentifier,
        })
      : {};
  }

  private async buildAndRunWorkspaceMigrationFromTo(
    args: ValidateBuildAndRunWorkspaceMigrationFromToArgs & {
      workspaceCustomApplicationUniversalIdentifier: string;
    },
  ): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | (WorkspaceMigrationOrchestratorSuccessfulResult & {
        hasSchemaMetadataChanged: boolean;
      })
  > {
    const {
      idByUniversalIdentifierByMetadataName,
      dryRun,
      shouldDeferActions,
      workspaceCustomApplicationUniversalIdentifier,
      ...buildArgs
    } = args;

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(buildArgs.workspaceId, [
        'flatApplicationMaps',
      ]);

    const requestedRoleByEditableGrant = buildArgs.buildOptions.isSystemBuild
      ? {}
      : await this.findRequestedRoleByEditableGrant({
          workspaceId: buildArgs.workspaceId,
          workspaceCustomApplicationUniversalIdentifier,
        });

    const buildStart = performance.now();
    const validateAndBuildResult =
      await this.workspaceMigrationBuildOrchestratorService
        .buildWorkspaceMigration({
          ...buildArgs,
          buildOptions: {
            ...buildArgs.buildOptions,
            workspaceCustomApplicationUniversalIdentifier,
            flatApplicationMaps,
            requestedRoleByEditableGrant,
          },
        })
        .catch((error) => {
          this.metricsService.recordHistogram({
            key: MetricsKeys.WorkspaceMigrationBuildDurationMs,
            value: performance.now() - buildStart,
            unit: 'ms',
            attributes: { status: 'error' },
            bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
          });

          this.logger.error(
            error,
            WorkspaceMigrationValidateBuildAndRunService.name,
          );
          throw new WorkspaceMigrationV2Exception(
            error.message,
            WorkspaceMigrationV2ExceptionCode.BUILDER_INTERNAL_SERVER_ERROR,
            { context: getFlatEntityMapsExceptionContext(error) },
          );
        });
    const buildMs = performance.now() - buildStart;

    this.metricsService.recordHistogram({
      key: MetricsKeys.WorkspaceMigrationBuildDurationMs,
      value: buildMs,
      unit: 'ms',
      attributes: { status: validateAndBuildResult.status },
      bucketBoundaries: WORKSPACE_MIGRATION_DURATION_MS_BUCKET_BOUNDARIES,
    });

    this.logger.perf(
      `[install-perf] buildWorkspaceMigration took ${buildMs.toFixed(1)}ms (status=${validateAndBuildResult.status})`,
      WorkspaceMigrationValidateBuildAndRunService.name,
    );

    if (validateAndBuildResult.status === 'fail') {
      if (this.isDebugEnabled) {
        this.logger.debug?.(
          JSON.stringify(validateAndBuildResult, null, 2),
          WorkspaceMigrationValidateBuildAndRunService.name,
        );
      }

      return validateAndBuildResult;
    }

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      idByUniversalIdentifierByMetadataName:
        idByUniversalIdentifierByMetadataName ?? {},
      workspaceMigration: validateAndBuildResult.workspaceMigration,
    });

    if (dryRun === true || workspaceMigration.actions.length === 0) {
      return {
        status: 'success',
        workspaceMigration,
        hasSchemaMetadataChanged: false,
      };
    }

    const actionCountsByTypeAndMetadataName: Record<string, number> = {};

    for (const action of workspaceMigration.actions) {
      const key = `${action.type}:${action.metadataName}`;

      actionCountsByTypeAndMetadataName[key] =
        (actionCountsByTypeAndMetadataName[key] ?? 0) + 1;
    }

    this.logger.perf(
      `[install-perf] validateBuildAndRunWorkspaceMigrationFromTo running ${workspaceMigration.actions.length} actions: ${JSON.stringify(actionCountsByTypeAndMetadataName)}`,
      WorkspaceMigrationValidateBuildAndRunService.name,
    );

    this.metricsService.recordHistogram({
      key: MetricsKeys.WorkspaceMigrationActionCount,
      value: workspaceMigration.actions.length,
      bucketBoundaries: WORKSPACE_MIGRATION_ACTION_COUNT_BUCKET_BOUNDARIES,
    });

    const runStart = performance.now();
    const { hasSchemaMetadataChanged, metadataEvents } =
      await this.workspaceMigrationRunnerService.run({
        workspaceId: args.workspaceId,
        workspaceMigration,
        shouldDeferActions,
      });
    const runMs = performance.now() - runStart;

    this.logger.perf(
      `[install-perf] workspaceMigrationRunnerService.run took ${runMs.toFixed(1)}ms for ${workspaceMigration.actions.length} actions`,
      WorkspaceMigrationValidateBuildAndRunService.name,
    );

    this.metadataEventEmitter.emitMetadataEvents({
      metadataEvents: metadataEvents,
      workspaceId: args.workspaceId,
    });

    return {
      status: 'success',
      workspaceMigration,
      hasSchemaMetadataChanged,
    };
  }

  public async validateBuildAndRunWorkspaceMigration({
    allFlatEntityOperationByMetadataName,
    workspaceId,
    isSystemBuild = false,
    applicationUniversalIdentifier,
    authContext,
    dryRun,
    shouldDeferActions,
  }: ValidateBuildAndRunWorkspaceMigrationFromMatriceArgs): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | (WorkspaceMigrationOrchestratorSuccessfulResult & {
        hasSchemaMetadataChanged: boolean;
      })
  > {
    return await this.validateBuildAndRunWorkspaceMigrationFromRecord({
      allFlatEntityOperationRecordByMetadataName:
        transpileFlatEntityOperationArrayToRecord(
          allFlatEntityOperationByMetadataName,
        ),
      workspaceId,
      isSystemBuild,
      applicationUniversalIdentifier,
      authContext,
      dryRun,
      shouldDeferActions,
    });
  }

  public async validateBuildAndRunWorkspaceMigrationFromRecord(
    args: ValidateBuildAndRunWorkspaceMigrationFromRecordArgs,
  ): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | (WorkspaceMigrationOrchestratorSuccessfulResult & {
        hasSchemaMetadataChanged: boolean;
        cascadeDeletionParentByUniversalIdentifier: Record<string, string>;
      })
  > {
    return await this.validateBuildAndRunWorkspaceMigrationFromRecordInternal({
      ...args,
      skipSideEffectExpandEngine: false,
    });
  }

  /**
   * @deprecated Legacy path for upgrade commands authored before the metadata
   * side-effect engine landed in v2.19. These commands declare their operation
   * matrix literally and must not flow through expandWithSideEffects, which
   * would inject engine-owned companions and collide on reserved identifiers.
   * See packages/twenty-server/docs/UPGRADE_COMMANDS.md.
   */
  public async validateBuildAndRunLegacyWorkspaceMigration({
    allFlatEntityOperationByMetadataName,
    workspaceId,
    isSystemBuild = false,
    applicationUniversalIdentifier,
    authContext,
    dryRun,
    shouldDeferActions,
  }: ValidateBuildAndRunWorkspaceMigrationFromMatriceArgs): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | (WorkspaceMigrationOrchestratorSuccessfulResult & {
        hasSchemaMetadataChanged: boolean;
      })
  > {
    return await this.validateBuildAndRunWorkspaceMigrationFromRecordInternal({
      allFlatEntityOperationRecordByMetadataName:
        transpileFlatEntityOperationArrayToRecord(
          allFlatEntityOperationByMetadataName,
        ),
      workspaceId,
      isSystemBuild,
      applicationUniversalIdentifier,
      authContext,
      dryRun,
      shouldDeferActions,
      skipSideEffectExpandEngine: true,
    });
  }

  private async validateBuildAndRunWorkspaceMigrationFromRecordInternal({
    allFlatEntityOperationRecordByMetadataName,
    workspaceId,
    isSystemBuild = false,
    applicationUniversalIdentifier,
    applicationDefaultRoleUniversalIdentifier,
    isMarketplaceApplication,
    excludedViewReferenceUniversalIdentifiers,
    prepareExpandedOperations,
    idByUniversalIdentifierByMetadataName,
    authContext,
    dryRun,
    shouldDeferActions,
    skipSideEffectExpandEngine,
  }: ValidateBuildAndRunWorkspaceMigrationFromRecordInternalArgs): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | (WorkspaceMigrationOrchestratorSuccessfulResult & {
        hasSchemaMetadataChanged: boolean;
        cascadeDeletionParentByUniversalIdentifier: Record<string, string>;
      })
  > {
    const callerMetadataNames = Object.keys(
      allFlatEntityOperationRecordByMetadataName,
    ) as AllMetadataName[];

    const {
      flatApplicationMaps,
      allRelatedFlatEntityMaps,
      allMetadataNameCacheToCompute,
    } =
      await this.workspaceMigrationFlatEntityMapsService.getOrRecomputeAllRelatedFlatEntityMaps(
        {
          workspaceId,
          callerMetadataNames,
        },
      );

    const {
      workspaceCustomFlatApplication: {
        universalIdentifier: workspaceCustomApplicationUniversalIdentifier,
      },
    } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    let resolvedFlatEntityOperationRecordByMetadataName =
      allFlatEntityOperationRecordByMetadataName;
    let cascadeDeletionParentByUniversalIdentifier: Record<string, string> = {};
    let sideEffectWarnings: MetadataSideEffectWarning[] = [];

    if (!skipSideEffectExpandEngine) {
      const sideEffectExpansionResult =
        this.metadataSideEffectEngineService.expandWithSideEffects({
          allFlatEntityOperationRecordByMetadataName,
          sideEffectRelatedFlatEntityMaps: allRelatedFlatEntityMaps,
          context: {
            buildOptions: { isSystemBuild, applicationUniversalIdentifier },
            workspaceCustomApplicationUniversalIdentifier,
          },
        });

      if (sideEffectExpansionResult.status === 'fail') {
        return sideEffectExpansionResult;
      }

      resolvedFlatEntityOperationRecordByMetadataName =
        sideEffectExpansionResult.allFlatEntityOperationRecordByMetadataName;
      cascadeDeletionParentByUniversalIdentifier =
        sideEffectExpansionResult.cascadeDeletionParentByUniversalIdentifier;
      sideEffectWarnings = sideEffectExpansionResult.warnings;

      prepareExpandedOperations?.(
        resolvedFlatEntityOperationRecordByMetadataName,
      );
    }

    const result =
      await this.computeAndRunWorkspaceMigrationFromResolvedOperations({
        allFlatEntityOperationRecordByMetadataName:
          resolvedFlatEntityOperationRecordByMetadataName,
        workspaceId,
        isSystemBuild,
        applicationUniversalIdentifier,
        applicationDefaultRoleUniversalIdentifier,
        isMarketplaceApplication,
        excludedViewReferenceUniversalIdentifiers,
        providedIdByUniversalIdentifierByMetadataName:
          idByUniversalIdentifierByMetadataName,
        authContext,
        cascadeDeletionParentByUniversalIdentifier,
        dryRun,
        shouldDeferActions,
        flatApplicationMaps,
        allRelatedFlatEntityMaps,
        allMetadataNameCacheToCompute,
        workspaceCustomApplicationUniversalIdentifier,
      });

    if (result.status === 'fail') {
      return result;
    }

    if (dryRun !== true) {
      for (const {
        metadataName,
        universalIdentifier,
        message,
      } of sideEffectWarnings) {
        this.logger.warn(
          `Workspace ${workspaceId}, ${metadataName} ${universalIdentifier}: ${message}`,
          WorkspaceMigrationValidateBuildAndRunService.name,
        );
      }
    }

    return { ...result, cascadeDeletionParentByUniversalIdentifier };
  }

  private async computeAndRunWorkspaceMigrationFromResolvedOperations({
    allFlatEntityOperationRecordByMetadataName,
    workspaceId,
    isSystemBuild,
    applicationUniversalIdentifier,
    applicationDefaultRoleUniversalIdentifier,
    isMarketplaceApplication,
    excludedViewReferenceUniversalIdentifiers,
    providedIdByUniversalIdentifierByMetadataName,
    authContext,
    cascadeDeletionParentByUniversalIdentifier,
    dryRun,
    shouldDeferActions,
    flatApplicationMaps,
    allRelatedFlatEntityMaps,
    allMetadataNameCacheToCompute,
    workspaceCustomApplicationUniversalIdentifier,
  }: ComputeAndRunWorkspaceMigrationFromResolvedOperationsArgs): Promise<
    | WorkspaceMigrationOrchestratorFailedResult
    | (WorkspaceMigrationOrchestratorSuccessfulResult & {
        hasSchemaMetadataChanged: boolean;
      })
  > {
    const {
      fromToAllFlatEntityMaps,
      inferDeletionFromMissingEntities,
      dependencyAllFlatEntityMaps,
      additionalCacheDataMaps,
      idByUniversalIdentifierByMetadataName,
    } =
      this.workspaceMigrationFlatEntityMapsService.computeFromToAllFlatEntityMapsAndBuildOptions(
        {
          allFlatEntityOperationRecordByMetadataName,
          applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
          flatApplicationMaps,
          allRelatedFlatEntityMaps,
          allMetadataNameCacheToCompute,
        },
      );

    const mergedIdByUniversalIdentifierByMetadataName: IdByUniversalIdentifierByMetadataName =
      { ...idByUniversalIdentifierByMetadataName };

    for (const metadataName of Object.values(ALL_METADATA_NAME)) {
      const providedIdByUniversalIdentifier =
        providedIdByUniversalIdentifierByMetadataName?.[metadataName];

      if (isDefined(providedIdByUniversalIdentifier)) {
        mergedIdByUniversalIdentifierByMetadataName[metadataName] = {
          ...providedIdByUniversalIdentifier,
          ...idByUniversalIdentifierByMetadataName[metadataName],
        };
      }
    }

    return await this.buildAndRunWorkspaceMigrationFromTo({
      buildOptions: {
        isSystemBuild,
        inferDeletionFromMissingEntities,
        applicationUniversalIdentifier,
        applicationDefaultRoleUniversalIdentifier,
        isMarketplaceApplication,
        excludedViewReferenceUniversalIdentifiers,
        authContext,
        cascadeDeletionParentByUniversalIdentifier,
      },
      fromToAllFlatEntityMaps,
      workspaceId,
      dependencyAllFlatEntityMaps,
      workspaceAllFlatEntityMaps: allRelatedFlatEntityMaps,
      additionalCacheDataMaps,
      idByUniversalIdentifierByMetadataName:
        mergedIdByUniversalIdentifierByMetadataName,
      dryRun,
      shouldDeferActions,
      workspaceCustomApplicationUniversalIdentifier,
    });
  }
}
