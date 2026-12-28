import { ok } from 'node:assert';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type ObjectPermissionService } from 'src/engine/metadata-modules/object-permission/object-permission.service';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export const runWithReadOnlyChatPermission = async <TResult>({
  workspaceId,
  userWorkspaceId,
  work,
}: {
  workspaceId: string;
  userWorkspaceId: string;
  work: () => Promise<TResult>;
}): Promise<TResult> => {
  const cache = getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  );
  const {
    roleIdsByTarget,
    flatRoleMaps,
    flatObjectPermissionMaps,
    flatObjectMetadataMaps,
  } = await cache.getOrRecompute(workspaceId, [
    'roleIdsByTarget',
    'flatRoleMaps',
    'flatObjectPermissionMaps',
    'flatObjectMetadataMaps',
  ]);
  const roleId = (roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? []).find(
    (candidateRoleId) => {
      const flatRole =
        flatRoleMaps.byUniversalIdentifier[
          flatRoleMaps.universalIdentifierById[candidateRoleId] ?? ''
        ];

      return isDefined(flatRole) && !isPrincipalBaseAccessRole(flatRole);
    },
  );

  ok(isDefined(roleId), 'The seeded chat member has no role');

  const roleUniversalIdentifier = flatRoleMaps.universalIdentifierById[roleId];
  const objectMetadata =
    flatObjectMetadataMaps.byUniversalIdentifier[
      STANDARD_OBJECTS.inboxThread.universalIdentifier
    ];

  ok(
    isDefined(roleUniversalIdentifier) && isDefined(objectMetadata),
    'The seeded chat permission metadata is missing',
  );

  const objectPermissions = Object.values(
    flatObjectPermissionMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (permission) =>
        permission.roleUniversalIdentifier === roleUniversalIdentifier,
    );
  const chatPermission = objectPermissions.find(
    ({ objectMetadataId }) => objectMetadataId === objectMetadata.id,
  );

  ok(
    chatPermission?.canReadObjectRecords === false &&
      chatPermission.canUpdateObjectRecords === false,
    'The seeded chat member already reads or updates every chat',
  );

  const service = getAppProviderByClassName<ObjectPermissionService>(
    'ObjectPermissionService',
  );
  // Sending the update permission would also overwrite the create one, which cannot be restored
  const setChatReadPermission = (canReadObjectRecords: boolean) =>
    service.upsertObjectPermissions({
      workspaceId,
      input: {
        roleId,
        objectPermissions: objectPermissions.map(({ objectMetadataId }) => ({
          objectMetadataId,
          ...(objectMetadataId === objectMetadata.id && {
            canReadObjectRecords,
          }),
        })),
      },
    });

  try {
    await setChatReadPermission(true);

    return await work();
  } finally {
    await setChatReadPermission(false);
  }
};
