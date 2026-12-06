import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

// Rules written by the channel visibility sync block deleting the fields they
// filter on: drop them first, and sync again once the fields are back
export const removeRowLevelPermissionRulesUsingFields = async ({
  workspaceId,
  fieldUniversalIdentifiers,
}: {
  workspaceId: string;
  fieldUniversalIdentifiers: string[];
}) => {
  const {
    flatRowLevelPermissionRuleMaps,
    flatRowLevelPermissionPredicateMaps,
    flatRowLevelPermissionPredicateGroupMaps,
  } = await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).getOrRecompute(workspaceId, [
    'flatRowLevelPermissionRuleMaps',
    'flatRowLevelPermissionPredicateMaps',
    'flatRowLevelPermissionPredicateGroupMaps',
  ]);
  const predicates = Object.values(
    flatRowLevelPermissionPredicateMaps.byUniversalIdentifier,
  ).filter(isDefined);
  const ruleUniversalIdentifiers = new Set(
    predicates
      .filter(
        ({
          fieldMetadataUniversalIdentifier,
          relationFieldMetadataUniversalIdentifier,
        }) =>
          [
            fieldMetadataUniversalIdentifier,
            relationFieldMetadataUniversalIdentifier,
          ].some(
            (universalIdentifier) =>
              isDefined(universalIdentifier) &&
              fieldUniversalIdentifiers.includes(universalIdentifier),
          ),
      )
      .map(
        ({ rowLevelPermissionRuleUniversalIdentifier }) =>
          rowLevelPermissionRuleUniversalIdentifier,
      )
      .filter(isDefined),
  );

  if (ruleUniversalIdentifiers.size === 0) {
    return;
  }

  const isInRemovedRule = ({
    rowLevelPermissionRuleUniversalIdentifier,
  }: {
    rowLevelPermissionRuleUniversalIdentifier: string | null;
  }) =>
    isDefined(rowLevelPermissionRuleUniversalIdentifier) &&
    ruleUniversalIdentifiers.has(rowLevelPermissionRuleUniversalIdentifier);
  const { workspaceCustomFlatApplication } =
    await getAppProviderByClassName<ApplicationService>(
      'ApplicationService',
    ).findWorkspaceTwentyStandardAndCustomApplicationOrThrow({ workspaceId });
  const result =
    await getAppProviderByClassName<WorkspaceMigrationValidateBuildAndRunService>(
      'WorkspaceMigrationValidateBuildAndRunService',
    ).validateBuildAndRunLegacyWorkspaceMigration({
      shouldDeferActions: false,
      workspaceId,
      isSystemBuild: true,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      allFlatEntityOperationByMetadataName: {
        rowLevelPermissionPredicate: {
          flatEntityToCreate: [],
          flatEntityToUpdate: [],
          flatEntityToDelete: predicates.filter(isInRemovedRule),
        },
        rowLevelPermissionPredicateGroup: {
          flatEntityToCreate: [],
          flatEntityToUpdate: [],
          flatEntityToDelete: Object.values(
            flatRowLevelPermissionPredicateGroupMaps.byUniversalIdentifier,
          )
            .filter(isDefined)
            .filter(isInRemovedRule),
        },
        rowLevelPermissionRule: {
          flatEntityToCreate: [],
          flatEntityToUpdate: [],
          flatEntityToDelete: Object.values(
            flatRowLevelPermissionRuleMaps.byUniversalIdentifier,
          )
            .filter(isDefined)
            .filter(({ universalIdentifier }) =>
              ruleUniversalIdentifiers.has(universalIdentifier),
            ),
        },
      },
    });

  if (result.status !== 'success') {
    throw new Error(
      `Could not remove the rules using the fields: ${JSON.stringify(result)}`,
    );
  }
};
