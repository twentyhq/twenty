import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isWorkspaceCustomApplication } from 'src/engine/core-modules/application/utils/is-workspace-custom-application.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { resolveApplicationRoleId } from 'src/engine/permissions/internal/principal/utils/resolve-application-role-id.util';

// An installed app's agent stays within the app's grant whoever runs it. An app
// with no role to confine to is left out, since the engine would then deny everything
export const findAgentRunConfiningApplication = ({
  applicationId,
  workspaceId,
  workspaceCustomApplicationId,
  flatApplicationMaps,
  flatRoleTargetByApplicationIdMaps,
}: {
  applicationId: string | null;
  workspaceId: string;
  workspaceCustomApplicationId: string;
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>;
  flatRoleTargetByApplicationIdMaps: Partial<
    Record<string, Pick<FlatRoleTarget, 'roleId'>>
  >;
}): FlatApplication | undefined => {
  const application = isDefined(applicationId)
    ? flatApplicationMaps.byId[applicationId]
    : undefined;

  if (
    !isDefined(application) ||
    isDefined(application.deletedAt) ||
    isWorkspaceCustomApplication({
      application,
      workspaceCustomApplicationId,
    }) ||
    application.universalIdentifier ===
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
  ) {
    return undefined;
  }

  const applicationRoleId = resolveApplicationRoleId({
    application,
    workspaceId,
    workspaceCustomApplicationId,
    flatRoleTargetByApplicationIdMaps,
  });

  return isDefined(applicationRoleId) ? application : undefined;
};
