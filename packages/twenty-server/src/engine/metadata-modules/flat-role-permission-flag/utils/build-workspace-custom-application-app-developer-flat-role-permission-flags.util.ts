import { getRolePermissionFlagUniversalIdentifier } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { v4 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { APP_DEVELOPER_ROLE_PERMISSION_FLAGS } from 'src/engine/metadata-modules/role/constants/app-developer-role-permission-flags.constant';
import { APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/app-developer-role-universal-identifier.constant';
import { type UniversalFlatRolePermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-permission-flag.type';

export const buildWorkspaceCustomApplicationAppDeveloperFlatRolePermissionFlags =
  ({
    ownerFlatApplication,
  }: {
    ownerFlatApplication: Pick<FlatApplication, 'universalIdentifier'>;
  }): (UniversalFlatRolePermissionFlag & { id: string })[] => {
    const now = new Date().toISOString();

    return APP_DEVELOPER_ROLE_PERMISSION_FLAGS.map((permissionFlagType) => {
      const permissionFlagUniversalIdentifier =
        SystemPermissionFlag[permissionFlagType];

      return {
        id: v4(),
        universalIdentifier: getRolePermissionFlagUniversalIdentifier({
          applicationUniversalIdentifier:
            ownerFlatApplication.universalIdentifier,
          roleUniversalIdentifier: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
          permissionFlagUniversalIdentifier,
        }),
        applicationUniversalIdentifier:
          ownerFlatApplication.universalIdentifier,
        permissionFlagUniversalIdentifier,
        roleUniversalIdentifier: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
        createdAt: now,
        updatedAt: now,
      };
    });
  };
