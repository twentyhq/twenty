import { getPrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/utils/get-private-universal-identifiers-by-metadata-name.util';
import {
  buildAllFlatEntityMaps,
  fieldWidgetOn,
  NAVIGATION_MENU_ITEM,
  PRIVATE_AGENT,
  PRIVATE_VIEW,
  PRIVATE_WORKFLOW,
  recordTableWidgetOn,
  ROLE_TARGET,
  SHARED_VIEW,
  viewNavigationMenuItem,
  WORKFLOW_VERSION,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/private-metadata-flat-entities.test-util';
import { validateManifestDoesNotReferencePrivateMetadataOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/validate-manifest-does-not-reference-private-metadata-or-throw.util';
import { FlatEntityMapsExceptionCode } from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';

const PRIVATE_UNIVERSAL_IDENTIFIERS_BY_METADATA_NAME =
  getPrivateUniversalIdentifiersByMetadataName(
    buildAllFlatEntityMaps({
      views: [PRIVATE_VIEW],
      agents: [PRIVATE_AGENT],
      workflows: [PRIVATE_WORKFLOW],
    }),
  );

const findFailureReport = (toAllUniversalFlatEntityMaps: AllFlatEntityMaps) => {
  try {
    validateManifestDoesNotReferencePrivateMetadataOrThrow({
      toAllUniversalFlatEntityMaps,
      privateUniversalIdentifiersByMetadataName:
        PRIVATE_UNIVERSAL_IDENTIFIERS_BY_METADATA_NAME,
    });
  } catch (error) {
    if (error instanceof WorkspaceMigrationBuilderException) {
      return error.failedWorkspaceMigrationBuildResult.report;
    }

    throw error;
  }

  return undefined;
};

const notFoundFailure = ({
  metadataName,
  universalIdentifier,
  referencedMetadataName,
  referencedUniversalIdentifier,
}: {
  metadataName: string;
  universalIdentifier: string;
  referencedMetadataName: string;
  referencedUniversalIdentifier: string;
}) => ({
  type: 'create',
  metadataName,
  flatEntityMinimalInformation: { universalIdentifier },
  errors: [
    expect.objectContaining({
      code: FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      message: `${referencedMetadataName} "${referencedUniversalIdentifier}" not found`,
    }),
  ],
});

describe('validateManifestDoesNotReferencePrivateMetadataOrThrow', () => {
  it('reports a navigation item on a private view as not found', () => {
    const report = findFailureReport(
      buildAllFlatEntityMaps({
        navigationMenuItems: [viewNavigationMenuItem(PRIVATE_VIEW)],
      }),
    );

    expect(report?.navigationMenuItem).toEqual([
      notFoundFailure({
        metadataName: 'navigationMenuItem',
        universalIdentifier: NAVIGATION_MENU_ITEM.universalIdentifier,
        referencedMetadataName: 'view',
        referencedUniversalIdentifier: PRIVATE_VIEW.universalIdentifier,
      }),
    ]);
  });

  it('reports a role assignment to a private agent as not found', () => {
    const report = findFailureReport(
      buildAllFlatEntityMaps({
        roleTargets: [
          {
            ...ROLE_TARGET,
            agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
          },
        ],
      }),
    );

    expect(report?.roleTarget).toEqual([
      notFoundFailure({
        metadataName: 'roleTarget',
        universalIdentifier: ROLE_TARGET.universalIdentifier,
        referencedMetadataName: 'agent',
        referencedUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
      }),
    ]);
  });

  it('reports a version of a private workflow as not found', () => {
    const report = findFailureReport(
      buildAllFlatEntityMaps({ workflowVersions: [WORKFLOW_VERSION] }),
    );

    expect(report?.workflowVersion).toEqual([
      notFoundFailure({
        metadataName: 'workflowVersion',
        universalIdentifier: WORKFLOW_VERSION.universalIdentifier,
        referencedMetadataName: 'workflow',
        referencedUniversalIdentifier: PRIVATE_WORKFLOW.universalIdentifier,
      }),
    ]);
  });

  it.each([
    { widgetType: 'RECORD_TABLE', widgetOn: recordTableWidgetOn },
    { widgetType: 'FIELD', widgetOn: fieldWidgetOn },
  ])(
    'reports a $widgetType widget configured with a private view as not found',
    ({ widgetOn }) => {
      const widget = widgetOn(PRIVATE_VIEW);

      const report = findFailureReport(
        buildAllFlatEntityMaps({
          pageLayoutWidgets: [widget],
        }),
      );

      expect(report?.pageLayoutWidget).toEqual([
        notFoundFailure({
          metadataName: 'pageLayoutWidget',
          universalIdentifier: widget.universalIdentifier,
          referencedMetadataName: 'view',
          referencedUniversalIdentifier: PRIVATE_VIEW.universalIdentifier,
        }),
      ]);
    },
  );

  it('leaves a manifest entity that reuses a private identifier to the uniqueness validation', () => {
    const report = findFailureReport(
      buildAllFlatEntityMaps({
        views: [{ ...PRIVATE_VIEW, isPrivate: false }],
      }),
    );

    expect(report).toBeUndefined();
  });

  it('accepts references to shared metadata', () => {
    const report = findFailureReport(
      buildAllFlatEntityMaps({
        views: [SHARED_VIEW],
        navigationMenuItems: [viewNavigationMenuItem(SHARED_VIEW)],
        pageLayoutWidgets: [
          recordTableWidgetOn(SHARED_VIEW),
          fieldWidgetOn(SHARED_VIEW),
        ],
      }),
    );

    expect(report).toBeUndefined();
  });
});
