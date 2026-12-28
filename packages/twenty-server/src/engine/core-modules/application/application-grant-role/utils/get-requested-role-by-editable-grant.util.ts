import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { isApplicationGrantRoleApprovalRequired } from 'src/engine/core-modules/application/application-grant-role/utils/is-application-grant-role-approval-required.util';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

// Keys and values are role universal identifiers. LOCAL apps are left out: their grant
// mirrors their request on every sync.
export const getRequestedRoleByEditableGrant = ({
  flatApplicationMaps,
  flatRoleMaps,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  flatApplicationMaps: FlatApplicationCacheMaps;
  flatRoleMaps: Pick<FlatEntityMaps<FlatRole>, 'universalIdentifierById'>;
  workspaceCustomApplicationUniversalIdentifier: string;
}): Partial<Record<string, string>> =>
  Object.fromEntries(
    Object.values(flatApplicationMaps.byId).flatMap((flatApplication) => {
      const requestedRoleUniversalIdentifier = isDefined(
        flatApplication?.requestedRoleId,
      )
        ? flatRoleMaps.universalIdentifierById[flatApplication.requestedRoleId]
        : undefined;

      return isDefined(flatApplication) &&
        !isDefined(flatApplication.deletedAt) &&
        isDefined(requestedRoleUniversalIdentifier) &&
        isApplicationGrantRoleApprovalRequired({
          flatApplication,
          workspaceCustomApplicationUniversalIdentifier,
        })
        ? [
            [
              getApplicationGrantRoleUniversalIdentifier({
                grantedApplicationUniversalIdentifier:
                  flatApplication.universalIdentifier,
                workspaceCustomApplicationUniversalIdentifier,
              }),
              requestedRoleUniversalIdentifier,
            ],
          ]
        : [];
    }),
  );
