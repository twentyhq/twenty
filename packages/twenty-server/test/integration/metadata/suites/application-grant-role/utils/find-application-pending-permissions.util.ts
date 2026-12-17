import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';

import { type ApplicationPendingPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-permissions.dto';

export const findApplicationPendingPermissions = async ({
  applicationId,
}: {
  applicationId: string;
}): Promise<ApplicationPendingPermissionsDTO | null> => {
  const { data } = await findOneApplication({
    input: { id: applicationId },
    gqlFields: `
      id
      pendingPermissions {
        recordsPermissions {
          canReadAllRecords
          canCreateAllRecords
          canUpdateAllRecords
          canSoftDeleteAllRecords
          canDestroyAllRecords
          objects {
            objectMetadataId
            objectUniversalIdentifier
            canReadAllRecords
            canCreateAllRecords
            canUpdateAllRecords
            canSoftDeleteAllRecords
            canDestroyAllRecords
          }
        }
        canUpdateAllSettings
        canAccessAllTools
        canAccessAllInboxChannels
        canAccessAllAgentChatChannels
        permissionFlagUniversalIdentifiers
      }
    `,
    expectToFail: false,
  });

  return (
    (
      data.findOneApplication as unknown as {
        pendingPermissions: ApplicationPendingPermissionsDTO | null;
      }
    ).pendingPermissions ?? null
  );
};
