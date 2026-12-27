import { getGrantingPermissionFlagType } from '@/application/utils/getGrantingPermissionFlagType';
import { isTwentyPermissionFlagGrantedByRoleAccess } from '@/application/utils/resolveRoleAccess';
import { PermissionFlagType } from '@/constants/PermissionFlagType';
import { SystemPermissionFlag } from '@/constants/SystemPermissionFlag';

const NO_ACCESS = {
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  permissionFlagUniversalIdentifiers: [],
};

describe('getGrantingPermissionFlagType', () => {
  it('resolves an item action to the role flag that grants it', () => {
    expect(getGrantingPermissionFlagType('workflow.run')).toBe(
      PermissionFlagType.WORKFLOWS,
    );
  });

  it('leaves a role flag as it is', () => {
    expect(getGrantingPermissionFlagType(PermissionFlagType.AI)).toBe(
      PermissionFlagType.AI,
    );
  });
});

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
        permissionFlag: 'workflow.update',
      }),
    ).toBe(expected);
  });
});
