import { ItemPermissionFlag } from '@/constants/ItemPermissionFlag';
import { getGrantingPermissionFlagType } from '@/application/utils/getGrantingPermissionFlagType';
import { PermissionFlagType } from '@/constants/PermissionFlagType';

describe('getGrantingPermissionFlagType', () => {
  it('resolves an item action to the role flag that grants it', () => {
    expect(getGrantingPermissionFlagType(ItemPermissionFlag.WORKFLOW_RUN)).toBe(
      PermissionFlagType.WORKFLOWS,
    );
  });

  it('leaves a role flag as it is', () => {
    expect(getGrantingPermissionFlagType(PermissionFlagType.AI)).toBe(
      PermissionFlagType.AI,
    );
  });
});
