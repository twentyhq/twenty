import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { getPrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/utils/get-private-universal-identifiers-by-metadata-name.util';
import {
  buildAllFlatEntityMaps,
  PRIVATE_AGENT,
  PRIVATE_VIEW,
  PRIVATE_WORKFLOW,
  ROLE_TARGET,
  SHARED_AGENT,
  SHARED_VIEW,
  viewNavigationMenuItem,
  WORKFLOW_VERSION,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/application-manifest-flat-entities.test-util';
import { getApplicationSubAllFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/get-application-sub-all-flat-entity-maps.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

const getApplicationSlice = (fromAllFlatEntityMaps: AllFlatEntityMaps) =>
  getApplicationSubAllFlatEntityMaps({
    applicationIds: [SHARED_VIEW.applicationId],
    fromAllFlatEntityMaps,
    privateUniversalIdentifiersByMetadataName:
      getPrivateUniversalIdentifiersByMetadataName(fromAllFlatEntityMaps),
  });

describe('getApplicationSubAllFlatEntityMaps', () => {
  it('excludes a private agent and its role assignment', () => {
    const result = getApplicationSlice(
      buildAllFlatEntityMaps({
        agents: [SHARED_AGENT, PRIVATE_AGENT],
        roleTargets: [
          {
            ...ROLE_TARGET,
            agentId: PRIVATE_AGENT.id,
            agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
          },
        ],
      }),
    );

    expect(Object.keys(result.flatAgentMaps.byUniversalIdentifier)).toEqual([
      SHARED_AGENT.universalIdentifier,
    ]);
    expect(result.flatRoleTargetMaps.byUniversalIdentifier).toEqual({});
  });

  it('prunes references to omitted children without changing the workspace cache', () => {
    const workspaceMaps = buildAllFlatEntityMaps({
      views: [SHARED_VIEW, PRIVATE_VIEW],
      navigationMenuItems: [viewNavigationMenuItem(PRIVATE_VIEW)],
    });
    const objectMetadata = getFlatObjectMetadataMock({
      id: SHARED_VIEW.objectMetadataId,
      universalIdentifier: SHARED_VIEW.objectMetadataUniversalIdentifier,
      applicationId: SHARED_VIEW.applicationId,
      viewUniversalIdentifiers: [
        SHARED_VIEW.universalIdentifier,
        PRIVATE_VIEW.universalIdentifier,
      ],
    });

    workspaceMaps.flatObjectMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow(
      {
        flatEntity: objectMetadata,
        flatEntityMaps: workspaceMaps.flatObjectMetadataMaps,
      },
    );

    const result = getApplicationSlice(workspaceMaps);

    expect(Object.keys(result.flatViewMaps.byUniversalIdentifier)).toEqual([
      SHARED_VIEW.universalIdentifier,
    ]);
    expect(
      result.flatObjectMetadataMaps.byUniversalIdentifier[
        objectMetadata.universalIdentifier
      ]?.viewUniversalIdentifiers,
    ).toEqual([SHARED_VIEW.universalIdentifier]);
    expect(
      workspaceMaps.flatObjectMetadataMaps.byUniversalIdentifier[
        objectMetadata.universalIdentifier
      ]?.viewUniversalIdentifiers,
    ).toEqual([
      SHARED_VIEW.universalIdentifier,
      PRIVATE_VIEW.universalIdentifier,
    ]);
    expect(result.flatNavigationMenuItemMaps.byUniversalIdentifier).toEqual({});
  });

  it('excludes a navigation item when another application owns its override-private view', () => {
    const view = {
      ...SHARED_VIEW,
      applicationId: 'other-application-id',
      applicationUniversalIdentifier: 'other-application-universal-identifier',
      overrides: {
        'workspace-custom-application-universal-identifier': {
          isPrivate: true,
        },
      },
    };
    const result = getApplicationSlice(
      buildAllFlatEntityMaps({
        views: [view],
        navigationMenuItems: [viewNavigationMenuItem(view)],
      }),
    );

    expect(result.flatNavigationMenuItemMaps.byUniversalIdentifier).toEqual({});
  });

  it('removes a private workflow and its versions', () => {
    const result = getApplicationSlice(
      buildAllFlatEntityMaps({
        workflows: [PRIVATE_WORKFLOW],
        workflowVersions: [WORKFLOW_VERSION],
      }),
    );

    expect(result.flatWorkflowMaps.byUniversalIdentifier).toEqual({});
    expect(result.flatWorkflowVersionMaps.byUniversalIdentifier).toEqual({});
  });
});
