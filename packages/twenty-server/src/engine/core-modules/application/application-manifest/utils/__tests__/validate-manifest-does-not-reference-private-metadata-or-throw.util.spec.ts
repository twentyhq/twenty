import { buildAllFlatEntityOperationRecordByMetadataNameFromFromTo } from 'src/engine/core-modules/application/application-manifest/utils/build-all-flat-entity-operation-record-by-metadata-name-from-from-to.util';
import {
  buildAllFlatEntityMaps,
  NAVIGATION_MENU_ITEM,
  PRIVATE_AGENT,
  PRIVATE_VIEW,
  PRIVATE_WORKFLOW,
  ROLE_TARGET,
  SHARED_VIEW,
  viewNavigationMenuItem,
  WORKFLOW_VERSION,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/application-manifest-flat-entities.test-util';
import { validateManifestDoesNotReferencePrivateMetadataOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/validate-manifest-does-not-reference-private-metadata-or-throw.util';
import { FlatEntityMapsExceptionCode } from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';

const findFailureReport = ({
  from = {},
  to,
}: {
  from?: Parameters<typeof buildAllFlatEntityMaps>[0];
  to: Parameters<typeof buildAllFlatEntityMaps>[0];
}) => {
  const allFlatEntityOperationRecordByMetadataName =
    buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
      fromAllFlatEntityMaps: buildAllFlatEntityMaps(from),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMaps(to),
      buildOptions: {
        applicationUniversalIdentifier:
          NAVIGATION_MENU_ITEM.applicationUniversalIdentifier,
        isSystemBuild: false,
      },
    });

  try {
    validateManifestDoesNotReferencePrivateMetadataOrThrow({
      allFlatEntityOperationRecordByMetadataName,
      privateUniversalIdentifiersByMetadataName: {
        view: new Set([PRIVATE_VIEW.universalIdentifier]),
        agent: new Set([PRIVATE_AGENT.universalIdentifier]),
        workflow: new Set([PRIVATE_WORKFLOW.universalIdentifier]),
      },
    });
  } catch (error) {
    if (error instanceof WorkspaceMigrationBuilderException) {
      return error.failedWorkspaceMigrationBuildResult.report;
    }

    throw error;
  }

  return undefined;
};

describe('validateManifestDoesNotReferencePrivateMetadataOrThrow', () => {
  it.each([
    {
      type: 'create',
      metadataName: 'navigationMenuItem',
      universalIdentifier: NAVIGATION_MENU_ITEM.universalIdentifier,
      from: {},
      to: { navigationMenuItems: [viewNavigationMenuItem(PRIVATE_VIEW)] },
      missingParent: `view "${PRIVATE_VIEW.universalIdentifier}"`,
    },
    {
      type: 'update',
      metadataName: 'navigationMenuItem',
      universalIdentifier: NAVIGATION_MENU_ITEM.universalIdentifier,
      from: { navigationMenuItems: [viewNavigationMenuItem(SHARED_VIEW)] },
      to: { navigationMenuItems: [viewNavigationMenuItem(PRIVATE_VIEW)] },
      missingParent: `view "${PRIVATE_VIEW.universalIdentifier}"`,
    },
    {
      type: 'create',
      metadataName: 'roleTarget',
      universalIdentifier: ROLE_TARGET.universalIdentifier,
      from: {},
      to: {
        roleTargets: [
          {
            ...ROLE_TARGET,
            agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
          },
        ],
      },
      missingParent: `agent "${PRIVATE_AGENT.universalIdentifier}"`,
    },
    {
      type: 'create',
      metadataName: 'workflowVersion',
      universalIdentifier: WORKFLOW_VERSION.universalIdentifier,
      from: {},
      to: { workflowVersions: [WORKFLOW_VERSION] },
      missingParent: `workflow "${PRIVATE_WORKFLOW.universalIdentifier}"`,
    },
  ])(
    'reports a $metadataName $type referencing private metadata',
    ({ type, metadataName, universalIdentifier, from, to, missingParent }) => {
      expect(findFailureReport({ from, to })).toMatchObject({
        [metadataName]: [
          {
            type,
            metadataName,
            flatEntityMinimalInformation: { universalIdentifier },
            errors: [
              {
                code: FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
                message: `${missingParent} not found`,
              },
            ],
          },
        ],
      });
    },
  );

  it('leaves a manifest entity that reuses a private identifier to the uniqueness validation', () => {
    const report = findFailureReport({
      to: {
        views: [{ ...PRIVATE_VIEW, isPrivate: false }],
      },
    });

    expect(report).toBeUndefined();
  });

  it('accepts references to shared metadata', () => {
    const report = findFailureReport({
      to: {
        views: [SHARED_VIEW],
        navigationMenuItems: [viewNavigationMenuItem(SHARED_VIEW)],
      },
    });

    expect(report).toBeUndefined();
  });
});
