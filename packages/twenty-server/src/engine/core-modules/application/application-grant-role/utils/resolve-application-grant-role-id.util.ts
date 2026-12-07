import { Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';

const logger = new Logger('ResolveApplicationGrantRoleId');

export const resolveApplicationGrantRoleId = ({
  flatApplication,
  workspaceId,
  workspaceCustomApplicationId,
  flatRoleTargetByApplicationIdMaps,
}: {
  flatApplication: Pick<
    FlatApplication,
    'id' | 'requestedRoleId' | 'sourceType'
  >;
  workspaceId: string;
  workspaceCustomApplicationId: string;
  flatRoleTargetByApplicationIdMaps: Partial<
    Record<string, Pick<FlatRoleTarget, 'roleId'>>
  >;
}): string | undefined => {
  if (
    isOAuthOnlyApplication(flatApplication) ||
    !isDefined(flatApplication.requestedRoleId)
  ) {
    return undefined;
  }

  if (flatApplication.id === workspaceCustomApplicationId) {
    return flatApplication.requestedRoleId;
  }

  const grantRoleId =
    flatRoleTargetByApplicationIdMaps[flatApplication.id]?.roleId;

  if (isDefined(grantRoleId)) {
    return grantRoleId;
  }

  // The requested role can be wider than what the admin approved, so a missing grant denies
  logger.warn(
    `Application ${flatApplication.id} has no grant role in workspace ${workspaceId}, it is denied`,
  );

  return undefined;
};
