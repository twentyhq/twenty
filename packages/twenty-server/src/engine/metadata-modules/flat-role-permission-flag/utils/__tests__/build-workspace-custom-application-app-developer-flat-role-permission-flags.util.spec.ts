import {
  PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER,
  PermissionFlagType,
} from 'twenty-shared/constants';

import { buildWorkspaceCustomApplicationAppDeveloperFlatRolePermissionFlags } from 'src/engine/metadata-modules/flat-role-permission-flag/utils/build-workspace-custom-application-app-developer-flat-role-permission-flags.util';
import { APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/app-developer-role-universal-identifier.constant';

const OWNER_FLAT_APPLICATION = {
  universalIdentifier: 'f3a9c1d2-7b64-4e85-9c0a-2d1e6f8b4a37',
};

describe('buildWorkspaceCustomApplicationAppDeveloperFlatRolePermissionFlags', () => {
  it('should grant only the settings needed to own and manage apps', () => {
    const flatRolePermissionFlags =
      buildWorkspaceCustomApplicationAppDeveloperFlatRolePermissionFlags({
        ownerFlatApplication: OWNER_FLAT_APPLICATION,
      });

    expect(
      flatRolePermissionFlags.map(({ permissionFlagUniversalIdentifier }) =>
        PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER.get(
          permissionFlagUniversalIdentifier,
        ),
      ),
    ).toEqual([
      PermissionFlagType.BILLING,
      PermissionFlagType.WORKSPACE_MEMBERS,
      PermissionFlagType.API_KEYS_AND_WEBHOOKS,
      PermissionFlagType.APPLICATIONS,
      PermissionFlagType.MARKETPLACE_APPS,
      PermissionFlagType.WORKSPACE,
      PermissionFlagType.ROLES,
      PermissionFlagType.UPLOAD_FILE,
    ]);
  });

  it('should attach every flag to the App developer role and the owner application with a stable identifier', () => {
    const build = () =>
      buildWorkspaceCustomApplicationAppDeveloperFlatRolePermissionFlags({
        ownerFlatApplication: OWNER_FLAT_APPLICATION,
      });

    expect(
      build().every(
        ({ roleUniversalIdentifier, applicationUniversalIdentifier }) =>
          roleUniversalIdentifier === APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER &&
          applicationUniversalIdentifier ===
            OWNER_FLAT_APPLICATION.universalIdentifier,
      ),
    ).toBe(true);
    expect(
      build().map(({ universalIdentifier }) => universalIdentifier),
    ).toEqual(build().map(({ universalIdentifier }) => universalIdentifier));
  });
});
