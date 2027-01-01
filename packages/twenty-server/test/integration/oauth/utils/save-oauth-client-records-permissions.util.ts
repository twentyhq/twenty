import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findRoleManifest } from 'test/integration/metadata/suites/application-grant-role/utils/save-application-grant-role.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import { type buildRecordsPermissions } from 'twenty-shared/application';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

export const saveOAuthClientRecordsPermissions = async ({
  applicationId,
  recordsPermissions,
}: {
  applicationId: string;
  recordsPermissions: ReturnType<typeof buildRecordsPermissions>;
}): Promise<void> => {
  const grantRole = await findApplicationGrantRole({
    applicationId,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
  });

  await saveRole({
    expectToFail: false,
    input: {
      ...(await findRoleManifest(grantRole!.role.id)),
      recordsPermissions: { ...recordsPermissions, objects: [] },
    },
  });
};
