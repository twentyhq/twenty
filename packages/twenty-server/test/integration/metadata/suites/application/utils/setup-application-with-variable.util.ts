import { TEST_APPLICATION_PACKAGE_JSON_CHECKSUM } from 'test/integration/metadata/suites/application/constants/test-application-package-json.constant';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import {
  type ApplicationPermissionGrant,
  type ApplicationVariableScope,
  type LegacyObjectPermissionManifest,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

export type ApplicationWithVariable = {
  id: string;
  requestedRoleId: string;
  universalIdentifier: string;
  variableKey: string;
};

export const setupApplicationWithVariable = async ({
  name,
  variableKey,
  variableScope,
  isSecret = false,
  value = variableScope === 'USER' ? undefined : 'initial',
  permissionFlagUniversalIdentifiers = variableScope === 'USER'
    ? [
        SystemPermissionFlag.APPLICATIONS,
        SystemPermissionFlag.CONNECTED_ACCOUNTS,
      ]
    : [SystemPermissionFlag.APPLICATIONS],
  objectPermissions = [],
  applicationPermissions,
}: {
  name: string;
  variableKey: string;
  variableScope?: ApplicationVariableScope;
  isSecret?: boolean;
  value?: string;
  permissionFlagUniversalIdentifiers?: string[];
  // An application-owned role can only be granted object permissions through
  // its own manifest; upserting them afterwards is refused.
  objectPermissions?: LegacyObjectPermissionManifest[];
  applicationPermissions?: ApplicationPermissionGrant[];
}): Promise<ApplicationWithVariable> => {
  const applicationUniversalIdentifier = uuidv4();
  const roleUniversalIdentifier = uuidv4();

  await setupApplicationForSync({
    applicationUniversalIdentifier,
    name,
    description: `${name} for application variable access tests`,
    sourcePath: `test-${applicationUniversalIdentifier}`,
  });

  await syncApplication({
    manifest: buildBaseManifest({
      appId: applicationUniversalIdentifier,
      roleId: roleUniversalIdentifier,
      overrides: {
        application: {
          universalIdentifier: applicationUniversalIdentifier,
          defaultRoleUniversalIdentifier: roleUniversalIdentifier,
          displayName: name,
          description: `${name} for application variable access tests`,
          applicationVariables: {
            [variableKey]: {
              universalIdentifier: uuidv4(),
              scope: variableScope,
              ...(isSecret ? { isSecret: true } : {}),
              ...(isSecret || !isDefined(value) ? {} : { value }),
            },
          },
          packageJsonChecksum: TEST_APPLICATION_PACKAGE_JSON_CHECKSUM,
          yarnLockChecksum: null,
        },
        roles: [
          {
            universalIdentifier: roleUniversalIdentifier,
            label: `${name} role`,
            description: 'Manages applications',
            canUpdateAllSettings: false,
            permissionFlagUniversalIdentifiers,
            objectPermissions,
            applicationPermissions,
          },
        ],
      },
    }),
    expectToFail: false,
  });

  const { data } = await findOneApplication({
    input: { universalIdentifier: applicationUniversalIdentifier },
    gqlFields: `
      id
      requestedRoleId
    `,
    expectToFail: false,
  });

  const { id, requestedRoleId } = data.findOneApplication;

  if (requestedRoleId === undefined) {
    throw new Error(`Application ${name} synced without its declared role`);
  }

  return {
    id,
    requestedRoleId,
    universalIdentifier: applicationUniversalIdentifier,
    variableKey,
  };
};
