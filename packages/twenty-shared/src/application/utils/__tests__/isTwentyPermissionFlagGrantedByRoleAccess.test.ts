import { ItemPermissionFlag } from '@/constants/ItemPermissionFlag';
import { isTwentyPermissionFlagGrantedByRoleAccess } from '@/application/utils/resolveRoleAccess';
import { SystemPermissionFlag } from '@/constants/SystemPermissionFlag';

const NO_ACCESS = {
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  permissionFlagUniversalIdentifiers: [],
};

describe('isTwentyPermissionFlagGrantedByRoleAccess with an item action', () => {
  it.each([
    [
      'the granting flag',
      {
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.WORKFLOWS],
      },
      true,
    ],
    ['all settings', { canUpdateAllSettings: true }, true],
    ['all tools only', { canAccessAllTools: true }, false],
    [
      'another flag',
      {
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
      },
      false,
    ],
  ])('with %s', (_, access, expected) => {
    expect(
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: { ...NO_ACCESS, ...access },
        permissionFlag: ItemPermissionFlag.WORKFLOW_UPDATE,
      }),
    ).toBe(expected);
  });
});
