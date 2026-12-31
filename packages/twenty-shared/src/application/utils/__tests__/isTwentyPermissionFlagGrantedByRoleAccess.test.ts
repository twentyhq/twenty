import { ItemPermissionFlag } from '@/constants/ItemPermissionFlag';
import { isTwentyPermissionFlagGrantedByRoleAccess } from '@/application/utils/resolveRoleAccess';
import { PermissionFlagType } from '@/constants/PermissionFlagType';
import { SystemPermissionFlag } from '@/constants/SystemPermissionFlag';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from '@/constants/TwentyPermissionFlagUniversalIdentifier';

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
    [
      'the action itself',
      {
        permissionFlagUniversalIdentifiers: [
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['workflow.update'],
        ],
      },
      true,
    ],
    [
      'another action on the same type',
      {
        permissionFlagUniversalIdentifiers: [
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['workflow.run'],
        ],
      },
      false,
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

  it.each([
    [PermissionFlagType.DATA_MODEL, true],
    [PermissionFlagType.LAYOUTS, true],
    [PermissionFlagType.VIEWS, false],
  ])('customizes record pages through %s (%s)', (heldFlag, expected) => {
    expect(
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: {
          ...NO_ACCESS,
          permissionFlagUniversalIdentifiers: [SystemPermissionFlag[heldFlag]],
        },
        permissionFlag: ItemPermissionFlag.RECORD_LAYOUT_UPDATE,
      }),
    ).toBe(expected);
  });

  it('does not grant the broad flag through one of its actions', () => {
    expect(
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: {
          ...NO_ACCESS,
          permissionFlagUniversalIdentifiers: [
            TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['workflow.update'],
          ],
        },
        permissionFlag: PermissionFlagType.WORKFLOWS,
      }),
    ).toBe(false);
  });

  it('grants an action no broad flag covers only through itself', () => {
    const isGranted = (access: Partial<typeof NO_ACCESS>) =>
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: { ...NO_ACCESS, ...access },
        permissionFlag: ItemPermissionFlag.INBOX_CHANNEL_OPEN,
      });

    expect(isGranted({ canUpdateAllSettings: true })).toBe(false);
    expect(isGranted({ canAccessAllTools: true })).toBe(false);
  });
});
