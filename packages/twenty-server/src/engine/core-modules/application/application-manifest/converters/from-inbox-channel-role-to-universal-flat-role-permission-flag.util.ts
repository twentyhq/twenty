import { getRolePermissionFlagUniversalIdentifier } from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';

import { type UniversalFlatRolePermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-permission-flag.type';

export const fromInboxChannelRoleToUniversalFlatRolePermissionFlag = ({
  inboxChannelUniversalIdentifier,
  roleUniversalIdentifier,
  applicationUniversalIdentifier,
  now,
}: {
  inboxChannelUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatRolePermissionFlag => {
  const permissionFlagUniversalIdentifier =
    TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[
      ItemPermissionFlag.INBOX_CHANNEL_OPEN
    ];

  return {
    universalIdentifier: getRolePermissionFlagUniversalIdentifier({
      applicationUniversalIdentifier,
      roleUniversalIdentifier,
      permissionFlagUniversalIdentifier,
      itemUniversalIdentifier: inboxChannelUniversalIdentifier,
    }),
    applicationUniversalIdentifier,
    roleUniversalIdentifier,
    permissionFlagUniversalIdentifier,
    scope: 'ONE_ITEM',
    workflowUniversalIdentifier: null,
    inboxChannelUniversalIdentifier,
    agentUniversalIdentifier: null,
    viewUniversalIdentifier: null,
    pageLayoutUniversalIdentifier: null,
    createdAt: now,
    updatedAt: now,
  };
};
