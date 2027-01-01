/* @license Enterprise */

import { msg } from '@lingui/core/macro';
import { RecordSharePrincipalType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';

export const assertRecordSharePrincipalExistsOrThrow = ({
  principal: { principalId, principalType },
  flatWorkspaceMemberMaps,
  flatRoleMaps,
}: {
  principal: Pick<RecordShareInput, 'principalId' | 'principalType'>;
  flatWorkspaceMemberMaps: {
    byId: Partial<Record<string, Pick<FlatWorkspaceMember, 'deletedAt'>>>;
  };
  flatRoleMaps: Pick<FlatRoleMaps, 'universalIdentifierById'>;
}): void => {
  const flatWorkspaceMember = flatWorkspaceMemberMaps.byId[principalId];

  if (
    principalType === RecordSharePrincipalType.WORKSPACE_MEMBER &&
    (!isDefined(flatWorkspaceMember) ||
      isDefined(flatWorkspaceMember.deletedAt))
  ) {
    throw new RecordShareException(
      `shareWith names a workspace member that does not belong to this workspace: ${principalId}`,
      RecordShareExceptionCode.INVALID_SHARE_WITH,
      {
        userFriendlyMessage: msg`shareWith names a workspace member that does not belong to this workspace`,
      },
    );
  }

  if (
    principalType === RecordSharePrincipalType.ROLE &&
    !isDefined(flatRoleMaps.universalIdentifierById[principalId])
  ) {
    throw new RecordShareException(
      `shareWith names a role that does not belong to this workspace: ${principalId}`,
      RecordShareExceptionCode.INVALID_SHARE_WITH,
      {
        userFriendlyMessage: msg`shareWith names a role that does not belong to this workspace`,
      },
    );
  }
};
