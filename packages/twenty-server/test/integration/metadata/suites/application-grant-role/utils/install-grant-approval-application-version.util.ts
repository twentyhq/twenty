import { findApplicationIdByUniversalIdentifier } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { type Manifest, type RoleManifest } from 'twenty-shared/application';

export type GrantApprovalRoleRequest = Pick<
  RoleManifest,
  'recordsPermissions'
> &
  Partial<
    Pick<
      RoleManifest,
      | 'permissionFlagUniversalIdentifiers'
      | 'canUpdateAllSettings'
      | 'canAccessAllTools'
      | 'canAccessAllAgentChatChannels'
    >
  >;

export const buildGrantApprovalManifest = ({
  applicationUniversalIdentifier,
  requestedRoleUniversalIdentifier,
  request,
  objects = [],
}: {
  applicationUniversalIdentifier: string;
  requestedRoleUniversalIdentifier: string;
  // null declares no role, so the application has no requested role
  request: GrantApprovalRoleRequest | null;
  objects?: Manifest['objects'];
}): Manifest =>
  buildBaseManifest({
    appId: applicationUniversalIdentifier,
    roleId: requestedRoleUniversalIdentifier,
    overrides: {
      roles:
        request === null
          ? []
          : [
              {
                universalIdentifier: requestedRoleUniversalIdentifier,
                label: `Grant approval role ${applicationUniversalIdentifier}`,
                canBeAssignedToUsers: false,
                canBeAssignedToApiKeys: false,
                ...request,
              },
            ],
      objects,
    },
  });

export const installGrantApprovalApplicationVersion = async ({
  version,
  ...manifestInput
}: Parameters<typeof buildGrantApprovalManifest>[0] & {
  version: string;
}): Promise<string> => {
  const { applicationUniversalIdentifier } = manifestInput;

  const tarball = await createAppTarball({
    'manifest.json': JSON.stringify(buildGrantApprovalManifest(manifestInput)),
    'package.json': JSON.stringify({
      name: `test-application-grant-approval-${applicationUniversalIdentifier}`,
      version,
    }),
  });

  const { errors: uploadErrors } = await uploadAppTarball({
    tarballBuffer: tarball,
    universalIdentifier: applicationUniversalIdentifier,
  });

  expect(uploadErrors).toBeUndefined();

  const { errors: installErrors } = await installApplication({
    input: { universalIdentifier: applicationUniversalIdentifier, version },
    expectToFail: false,
  });

  expect(installErrors).toBeUndefined();

  return (await findApplicationIdByUniversalIdentifier({
    universalIdentifier: applicationUniversalIdentifier,
  }))!;
};
