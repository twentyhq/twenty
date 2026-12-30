import { buildExplicitObjectPermissionByObjectId } from 'src/engine/core-modules/tool-provider/utils/build-explicit-object-permission-by-object-id.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const buildFlatObjectMetadataMaps = (
  objects: { id: string; universalIdentifier: string }[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    objects.map((object) => [
      object.universalIdentifier,
      getFlatObjectMetadataMock(object),
    ]),
  ),
});

const flatObjectMetadataMaps = buildFlatObjectMetadataMaps([
  { id: 'company-id', universalIdentifier: 'company' },
  { id: 'person-id', universalIdentifier: 'person' },
]);

describe('buildExplicitObjectPermissionByObjectId', () => {
  it('lets an object denied on its own override its all-objects grant', () => {
    const permissionByObjectId = buildExplicitObjectPermissionByObjectId({
      explicitObjectGrants: {
        recordsPermissions: {
          canReadAllRecords: true,
          canUpdateAllRecords: true,
          objects: [
            {
              objectUniversalIdentifier: 'person',
              canReadAllRecords: false,
              canUpdateAllRecords: false,
            },
          ],
        },
      },
      flatObjectMetadataMaps,
    });

    expect(permissionByObjectId.get('company-id')).toEqual({
      canReadAllRecords: true,
      canCreateAllRecords: true,
      canUpdateAllRecords: true,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
    });
    expect(permissionByObjectId.has('person-id')).toBe(false);
  });

  it('grants an object named on its own', () => {
    const permissionByObjectId = buildExplicitObjectPermissionByObjectId({
      explicitObjectGrants: {
        recordsPermissions: {
          objects: [
            { objectUniversalIdentifier: 'company', canReadAllRecords: true },
          ],
        },
      },
      flatObjectMetadataMaps,
    });

    expect([...permissionByObjectId.keys()]).toEqual(['company-id']);
    expect(permissionByObjectId.get('company-id')?.canReadAllRecords).toBe(
      true,
    );
  });
});
