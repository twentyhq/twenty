import {
  PRIVATE_AGENT,
  PRIVATE_VIEW,
  ROLE_TARGET,
  SHARED_VIEW,
  viewNavigationMenuItem,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/application-manifest-flat-entities.test-util';
import { validateManifestDoesNotReferencePrivateMetadataOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/validate-manifest-does-not-reference-private-metadata-or-throw.util';
import { FlatEntityMapsExceptionCode } from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';

const notFoundFailure = ({
  type,
  parentUniversalIdentifier,
}: {
  type: 'create' | 'update';
  parentUniversalIdentifier: string;
}) =>
  expect.objectContaining({
    type,
    errors: [
      expect.objectContaining({
        code: FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
        value: parentUniversalIdentifier,
      }),
    ],
  });

describe('validateManifestDoesNotReferencePrivateMetadataOrThrow', () => {
  it('reports the planned create and update that reference private metadata', () => {
    const roleTarget = {
      ...ROLE_TARGET,
      agentId: PRIVATE_AGENT.id,
      agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
    };
    const updatedItem = viewNavigationMenuItem(PRIVATE_VIEW);
    const sharedItem = {
      ...viewNavigationMenuItem(SHARED_VIEW),
      id: 'shared-navigation-item-id',
      universalIdentifier: 'shared-navigation-item',
    };

    expect(() =>
      validateManifestDoesNotReferencePrivateMetadataOrThrow({
        allFlatEntityOperationRecordByMetadataName: {
          roleTarget: {
            flatEntityToCreate: {
              [roleTarget.universalIdentifier]: roleTarget,
            },
            flatEntityToUpdate: {},
            flatEntityToDelete: {},
          },
          navigationMenuItem: {
            flatEntityToCreate: {
              [sharedItem.universalIdentifier]: sharedItem,
            },
            flatEntityToUpdate: {
              [updatedItem.universalIdentifier]: updatedItem,
            },
            flatEntityToDelete: {},
          },
        },
        privateUniversalIdentifiersByMetadataName: {
          view: new Set([PRIVATE_VIEW.universalIdentifier]),
          agent: new Set([PRIVATE_AGENT.universalIdentifier]),
          workflow: new Set(),
        },
      }),
    ).toThrow(
      expect.objectContaining({
        failedWorkspaceMigrationBuildResult: {
          status: 'fail',
          report: expect.objectContaining({
            roleTarget: [
              notFoundFailure({
                type: 'create',
                parentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
              }),
            ],
            navigationMenuItem: [
              notFoundFailure({
                type: 'update',
                parentUniversalIdentifier: PRIVATE_VIEW.universalIdentifier,
              }),
            ],
          }),
        },
      }),
    );
  });
});
