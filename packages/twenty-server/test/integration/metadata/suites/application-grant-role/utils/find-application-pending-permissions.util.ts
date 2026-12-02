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
        canReadAllObjectRecords
        canCreateAllObjectRecords
        canUpdateAllObjectRecords
        canSoftDeleteAllObjectRecords
        canDestroyAllObjectRecords
        canUpdateAllSettings
        canAccessAllTools
        canAccessAllAgentChatChannels
        objectPermissions {
          objectMetadataId
          objectUniversalIdentifier
          canReadObjectRecords
          canCreateObjectRecords
          canUpdateObjectRecords
          canSoftDeleteObjectRecords
          canDestroyObjectRecords
        }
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
