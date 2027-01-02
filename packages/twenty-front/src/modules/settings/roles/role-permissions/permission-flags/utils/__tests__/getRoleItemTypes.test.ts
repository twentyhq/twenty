import { getRoleItemTypes } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleItemTypes';

const getShareableItemTypeKeys = (isMetadataSharingEnabled: boolean) =>
  getRoleItemTypes({ isMetadataSharingEnabled })
    .filter(({ actions }) =>
      actions.some(({ itemPermissionFlag }) =>
        itemPermissionFlag.endsWith('.share'),
      ),
    )
    .map(({ key }) => key);

describe('getRoleItemTypes', () => {
  it('should offer the share action on every shareable item type', () => {
    expect(getShareableItemTypeKeys(true)).toEqual([
      'workflow',
      'agent',
      'view',
      'page',
    ]);
  });

  it('should leave the share action out while sharing is off', () => {
    expect(getShareableItemTypeKeys(false)).toEqual([]);
  });
});
