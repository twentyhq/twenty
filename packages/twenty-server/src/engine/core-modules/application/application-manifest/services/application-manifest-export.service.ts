import { ApplicationLogicFunctionExportService } from 'src/engine/core-modules/application/application-manifest/services/application-logic-function-export.service';
import { APPLICATION_EXPORT_FILE_BUDGET_BYTES } from 'src/engine/core-modules/application/application-manifest/constants/application-export-file-budget-bytes.constant';
import { ApplicationPublicAssetExportService } from 'src/engine/core-modules/application/application-manifest/services/application-public-asset-export.service';
import { Injectable } from '@nestjs/common';

import { type Manifest } from 'twenty-shared/application';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatApplicationToApplicationManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-application-to-application-manifest.util';
import { ApplicationFrontComponentExportService } from 'src/engine/core-modules/application/application-manifest/services/application-front-component-export.service';
import { type ApplicationExport } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { assertFlatApplicationIsExportable } from 'src/engine/core-modules/application/application-manifest/utils/assert-flat-application-is-exportable.util';
import { buildInstalledApplicationsManifest } from 'src/engine/core-modules/application/application-manifest/utils/build-installed-applications-manifest.util';
import { classifyApplicationFlatEntities } from 'src/engine/core-modules/application/application-manifest/utils/classify-application-flat-entities.util';
import { getApplicationSubAllFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/get-application-sub-all-flat-entity-maps.util';
import { getPrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/utils/get-private-universal-identifiers-by-metadata-name.util';
import { reconstructAgentsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-agents-manifest.util';
import { buildFormulaFieldDescriptorsFromUniversalFlatEntityMaps } from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-universal-flat-entity-maps.util';
import { reconstructEventsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-events-manifest.util';
import { reconstructDataModelManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-data-model-manifest.util';
import { getResolvableReferenceUniversalIdentifiers } from 'src/engine/core-modules/application/application-manifest/utils/get-resolvable-reference-universal-identifiers.util';
import { reconstructNavigationMenuItemsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-navigation-menu-items-manifest.util';
import { reconstructPageLayoutsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-page-layouts-manifest.util';
import { reconstructInboxChannelsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-inbox-channels-manifest.util';
import { reconstructRolesManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-roles-manifest.util';
import { reconstructRelatedRecordPathsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-related-record-paths-manifest.util';
import { reconstructSkillsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-skills-manifest.util';
import { reconstructTriggersManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-triggers-manifest.util';
import { reconstructValidationRulesManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-validation-rules-manifest.util';
import { reconstructViewsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-views-manifest.util';
import { reconstructWorkflowsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-workflows-manifest.util';
import { ApplicationDependencyFilesService } from 'src/engine/core-modules/application/application-package/application-dependency-files.service';
import { ApplicationRegistrationLookupService } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.service';
import { ApplicationTranslationCacheService } from 'src/engine/core-modules/application/application-translation/application-translation-cache.service';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const PLACEHOLDER_DEFAULT_ROLE_UNIVERSAL_IDENTIFIER =
  ADMIN_ROLE_UNIVERSAL_IDENTIFIER;

const findUniversalIdentifierById = ({
  flatEntityMaps,
  id,
}: {
  flatEntityMaps: { universalIdentifierById: Partial<Record<string, string>> };
  id: string | null;
}): string | undefined =>
  isDefined(id) ? flatEntityMaps.universalIdentifierById[id] : undefined;

@Injectable()
export class ApplicationManifestExportService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationPublicAssetExportService: ApplicationPublicAssetExportService,
    private readonly applicationLogicFunctionExportService: ApplicationLogicFunctionExportService,
    private readonly applicationFrontComponentExportService: ApplicationFrontComponentExportService,
    private readonly applicationDependencyFilesService: ApplicationDependencyFilesService,
    private readonly applicationTranslationCacheService: ApplicationTranslationCacheService,
    private readonly applicationRegistrationLookupService: ApplicationRegistrationLookupService,
    private readonly applicationService: ApplicationService,
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
  ) {}

  async exportApplication({
    workspaceId,
    applicationUniversalIdentifier,
    shouldIncludeDependencies = false,
    shouldIncludeSourceFiles = false,
    shouldIncludeSourceDependencies = false,
    shouldIncludeLogicFunctionSources = false,
    shouldIncludePublicAssets = false,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    shouldIncludeDependencies?: boolean;
    shouldIncludeSourceFiles?: boolean;
    shouldIncludeSourceDependencies?: boolean;
    shouldIncludeLogicFunctionSources?: boolean;
    shouldIncludePublicAssets?: boolean;
  }): Promise<ApplicationExport> {
    const { flatApplicationMaps, featureFlagsMap, ...allFlatEntityMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        ...Object.values(ALL_METADATA_NAME).map(getMetadataFlatEntityMapsKey),
        'flatApplicationMaps',
        'featureFlagsMap',
      ]);

    const flatApplication = findActiveFlatApplicationByUniversalIdentifier(
      flatApplicationMaps,
      applicationUniversalIdentifier,
    );

    if (!isDefined(flatApplication)) {
      throw new ApplicationException(
        `Application "${applicationUniversalIdentifier}" is not installed in workspace "${workspaceId}"`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    assertFlatApplicationIsExportable(flatApplication);

    await this.applicationRegistrationLookupService.findOneOwnedByWorkspaceOrThrow(
      {
        universalIdentifier: applicationUniversalIdentifier,
        workspaceId,
      },
    );

    const privateUniversalIdentifiersByMetadataName =
      getPrivateUniversalIdentifiersByMetadataName(allFlatEntityMaps);
    const applicationAllFlatEntityMaps = getApplicationSubAllFlatEntityMaps({
      applicationIds: [flatApplication.id],
      fromAllFlatEntityMaps: allFlatEntityMaps,
      privateUniversalIdentifiersByMetadataName,
    });

    const {
      objects,
      fields,
      indexes,
      coverage: dataModelCoverage,
    } = reconstructDataModelManifest({
      applicationAllFlatEntityMaps,
      getFormulaFields: (objectUniversalIdentifier) => {
        const universalFlatObjectMetadata =
          allFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
            objectUniversalIdentifier
          ];

        if (!isDefined(universalFlatObjectMetadata)) {
          return [];
        }

        return buildFormulaFieldDescriptorsFromUniversalFlatEntityMaps({
          universalFlatObjectMetadata,
          universalFlatObjectMetadataMaps:
            allFlatEntityMaps.flatObjectMetadataMaps,
          universalFlatFieldMetadataMaps:
            allFlatEntityMaps.flatFieldMetadataMaps,
        });
      },
    });
    const exportedObjectUniversalIdentifiers = new Set(
      objects.map(({ universalIdentifier }) => universalIdentifier),
    );
    const resolvableFieldUniversalIdentifiers =
      getResolvableReferenceUniversalIdentifiers({
        coverage: dataModelCoverage,
        metadataName: 'fieldMetadata',
      });
    const {
      permissionFlags,
      roles,
      coverage: rolesCoverage,
    } = reconstructRolesManifest({
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      exportedObjectUniversalIdentifiers,
      resolvableFieldUniversalIdentifiers,
    });
    const {
      views,
      viewFields,
      coverage: viewsCoverage,
    } = reconstructViewsManifest({
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      exportedObjectUniversalIdentifiers,
    });
    const dependencyFiles = shouldIncludeDependencies
      ? await this.applicationDependencyFilesService.getExportedDependencyFiles(
          { workspaceId, applicationUniversalIdentifier },
        )
      : [];
    const fileBudget = {
      remainingBytes: Math.max(
        0,
        APPLICATION_EXPORT_FILE_BUDGET_BYTES -
          Buffer.byteLength(JSON.stringify(dependencyFiles)),
      ),
    };
    const {
      frontComponents,
      files: sourceFiles,
      coverage: frontComponentsCoverage,
    } = await this.applicationFrontComponentExportService.exportFrontComponents(
      {
        workspaceId,
        applicationUniversalIdentifier,
        applicationAllFlatEntityMaps,
        shouldIncludeSourceFiles,
        shouldIncludeSourceDependencies,
        fileBudget,
      },
    );
    const {
      pageLayouts,
      pageLayoutTabs,
      pageLayoutWidgets,
      coverage: pageLayoutsCoverage,
    } = reconstructPageLayoutsManifest({
      exportedFrontComponentUniversalIdentifiers: new Set(
        frontComponents.map(({ universalIdentifier }) => universalIdentifier),
      ),
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      exportedObjectUniversalIdentifiers,
    });
    const { navigationMenuItems, coverage: navigationMenuItemsCoverage } =
      reconstructNavigationMenuItemsManifest({
        applicationAllFlatEntityMaps,
        allFlatEntityMaps,
        exportedObjectUniversalIdentifiers,
        resolvableViewUniversalIdentifiers:
          getResolvableReferenceUniversalIdentifiers({
            coverage: viewsCoverage,
            metadataName: 'view',
          }),
        resolvablePageLayoutUniversalIdentifiers:
          getResolvableReferenceUniversalIdentifiers({
            coverage: pageLayoutsCoverage,
            metadataName: 'pageLayout',
          }),
      });
    const {
      logicFunctions,
      files: logicFunctionFiles,
      coverage: logicFunctionsCoverage,
    } = await this.applicationLogicFunctionExportService.exportLogicFunctions({
      workspaceId,
      applicationUniversalIdentifier,
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      shouldIncludeLogicFunctionSources,
      fileBudget,
      exportedFiles: sourceFiles,
    });
    sourceFiles.push(...logicFunctionFiles);

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const connectedAccounts =
      await this.connectedAccountMetadataService.findAllForWorkflowStepResolution(
        { workspaceId },
      );
    const { agents, coverage: agentsCoverage } = reconstructAgentsManifest({
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      resolvableRoleUniversalIdentifiers:
        getResolvableReferenceUniversalIdentifiers({
          coverage: rolesCoverage,
          metadataName: 'role',
        }),
    });
    const { events, coverage: eventsCoverage } = reconstructEventsManifest({
      applicationAllFlatEntityMaps,
    });
    const { workflows, coverage: workflowsCoverage } =
      reconstructWorkflowsManifest({
        applicationAllFlatEntityMaps,
        allFlatEntityMaps,
        exportedObjectUniversalIdentifiers,
        resolvableFieldUniversalIdentifiers,
        exportedAgentUniversalIdentifiers: new Set(
          agents.map(({ universalIdentifier }) => universalIdentifier),
        ),
        exportedEventUniversalIdentifiers: new Set(
          events.map(({ universalIdentifier }) => universalIdentifier),
        ),
        isWorkspaceCustomApplication:
          flatApplication.id === workspaceCustomFlatApplication.id,
        connectedAccounts,
      });
    const { triggers, coverage: triggersCoverage } =
      reconstructTriggersManifest({
        applicationAllFlatEntityMaps,
        allFlatEntityMaps,
        exportedLogicFunctions: logicFunctions,
        exportedObjectUniversalIdentifiers,
        exportedAgentUniversalIdentifiers: new Set(
          agents.map(({ universalIdentifier }) => universalIdentifier),
        ),
        exportedEventUniversalIdentifiers: new Set(
          events.map(({ universalIdentifier }) => universalIdentifier),
        ),
      });
    const { skills, coverage: skillsCoverage } = reconstructSkillsManifest({
      applicationAllFlatEntityMaps,
    });
    const { validationRules, coverage: validationRulesCoverage } =
      reconstructValidationRulesManifest({
        applicationAllFlatEntityMaps,
        allFlatEntityMaps,
        exportedObjectUniversalIdentifiers,
        resolvableFieldUniversalIdentifiers,
      });
    const { relatedRecordPaths, coverage: relatedRecordPathsCoverage } =
      reconstructRelatedRecordPathsManifest({ applicationAllFlatEntityMaps });
    const { inboxChannels, coverage: inboxChannelsCoverage } =
      reconstructInboxChannelsManifest({
        applicationAllFlatEntityMaps,
        resolvableRoleUniversalIdentifiers:
          getResolvableReferenceUniversalIdentifiers({
            coverage: rolesCoverage,
            metadataName: 'role',
          }),
      });
    const translations = isDefined(flatApplication.applicationRegistrationId)
      ? await this.applicationTranslationCacheService.getCatalogsByLocale(
          flatApplication.applicationRegistrationId,
        )
      : undefined;

    const {
      publicAssets,
      files: publicAssetFiles,
      coverage: publicAssetCoverage,
    } = shouldIncludePublicAssets
      ? await this.applicationPublicAssetExportService.exportPublicAssets({
          workspaceId,
          applicationId: flatApplication.id,
          applicationUniversalIdentifier,
          fileBudget,
        })
      : { publicAssets: [], files: [], coverage: [] };

    const manifest: Manifest = {
      application: fromFlatApplicationToApplicationManifest({
        flatApplication,
        defaultRoleUniversalIdentifier:
          findUniversalIdentifierById({
            flatEntityMaps: allFlatEntityMaps.flatRoleMaps,
            id: flatApplication.requestedRoleId,
          }) ?? PLACEHOLDER_DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
      }),
      objects,
      fields,
      indexes,
      logicFunctions,
      events,
      frontComponents,
      permissionFlags,
      roles,
      skills,
      agents,
      publicAssets,
      views,
      viewFields,
      navigationMenuItems,
      pageLayouts,
      pageLayoutWidgets,
      pageLayoutTabs,
      commandMenuItems: [],
      timelineActivityTypes: [],
      settingsMenuItems: [],
      relatedRecordPaths,
      inboxChannels,
      ...(flatApplication.id === workspaceCustomFlatApplication.id &&
      featureFlagsMap[
        FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED
      ] === true
        ? {
            installedApplications: buildInstalledApplicationsManifest({
              flatApplicationMaps,
              workspaceCustomFlatApplication,
            }),
          }
        : {}),
      workflows,
      validationRules,
      triggers,
      ...(isDefined(translations) ? { translations } : {}),
    };

    return {
      application: {
        universalIdentifier: flatApplication.universalIdentifier,
        displayName: flatApplication.name,
        sourceType: flatApplication.sourceType,
      },
      manifest,
      coverage: [
        ...classifyApplicationFlatEntities({
          privateUniversalIdentifiersByMetadataName,
          flatApplication,
          applicationAllFlatEntityMaps,
          allFlatEntityMaps,
          reconstructedCoverage: [
            ...dataModelCoverage,
            ...frontComponentsCoverage,
            ...logicFunctionsCoverage,
            ...rolesCoverage,
            ...viewsCoverage,
            ...pageLayoutsCoverage,
            ...navigationMenuItemsCoverage,
            ...workflowsCoverage,
            ...agentsCoverage,
            ...triggersCoverage,
            ...eventsCoverage,
            ...skillsCoverage,
            ...validationRulesCoverage,
            ...relatedRecordPathsCoverage,
            ...inboxChannelsCoverage,
          ],
        }),
        ...publicAssetCoverage,
      ],
      files: [
        ...(shouldIncludeDependencies ? dependencyFiles : []),
        ...sourceFiles.filter(
          (file) => !publicAssetFiles.some((asset) => asset.path === file.path),
        ),
        ...publicAssetFiles,
      ],
    };
  }
}
