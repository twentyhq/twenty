import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { getRolePermissionFlagUniversalIdentifiers } from 'src/engine/metadata-modules/role/utils/get-role-permission-flag-universal-identifiers.util';

const permissionFlagById = new Map([
  ['workflows', { universalIdentifier: SystemPermissionFlag.WORKFLOWS }],
  ['views', { universalIdentifier: SystemPermissionFlag.VIEWS }],
]);

describe('getRolePermissionFlagUniversalIdentifiers', () => {
  it('should not grant the role a permission it holds on one item only', () => {
    expect(
      getRolePermissionFlagUniversalIdentifiers({
        rolePermissionFlags: [
          {
            flag: PermissionFlagType.VIEWS,
            permissionFlagId: 'views',
            scope: 'ALL_ITEMS',
          },
          {
            flag: PermissionFlagType.WORKFLOWS,
            permissionFlagId: 'workflows',
            scope: 'ONE_ITEM',
          },
        ],
        permissionFlagById,
      }),
    ).toEqual([SystemPermissionFlag.VIEWS]);
  });
});
