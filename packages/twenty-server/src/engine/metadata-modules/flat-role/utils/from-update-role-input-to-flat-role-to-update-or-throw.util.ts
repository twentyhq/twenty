import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { getInboxChannelAccessFromRoleInputOrThrow } from 'src/engine/metadata-modules/flat-role/utils/get-inbox-channel-access-from-role-input-or-throw.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { type UpdateRoleInput } from 'src/engine/metadata-modules/role/dtos/update-role.input';

export const fromUpdateRoleInputToFlatRoleToUpdateOrThrow = ({
  flatRoleMaps,
  updateRoleInput,
}: {
  flatRoleMaps: FlatEntityMaps<FlatRole>;
  updateRoleInput: UpdateRoleInput;
}): FlatRole => {
  const existingFlatRole = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: updateRoleInput.id,
    flatEntityMaps: flatRoleMaps,
  });

  if (!isDefined(existingFlatRole)) {
    throw new PermissionsException(
      'Role not found',
      PermissionsExceptionCode.ROLE_NOT_FOUND,
      {
        userFriendlyMessage: msg`The role you are looking for could not be found. It may have been deleted or you may not have access to it.`,
      },
    );
  }

  const {
    canAccessAllInboxChannels,
    canAccessAllAgentChatChannels,
    ...update
  } = updateRoleInput.update;

  return {
    ...existingFlatRole,
    ...update,
    canAccessAllAgentChatChannels:
      getInboxChannelAccessFromRoleInputOrThrow({
        canAccessAllInboxChannels,
        canAccessAllAgentChatChannels,
      }) ?? existingFlatRole.canAccessAllAgentChatChannels,
    canCreateAllObjectRecords:
      update.canUpdateAllObjectRecords ??
      existingFlatRole.canCreateAllObjectRecords,
  };
};
