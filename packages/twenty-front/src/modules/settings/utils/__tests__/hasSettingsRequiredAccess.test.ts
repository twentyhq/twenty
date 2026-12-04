import { hasSettingsRequiredAccess } from '@/settings/utils/hasSettingsRequiredAccess';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { buildRecordFromKeysWithSameValue } from '~/utils/array/buildRecordFromKeysWithSameValue';

const permissionFlagMap = {
  ...buildRecordFromKeysWithSameValue(Object.values(PermissionFlagType), false),
  [PermissionFlagType.SECURITY]: true,
};

describe('hasSettingsRequiredAccess', () => {
  it('should grant access when nothing is required', () => {
    expect(hasSettingsRequiredAccess({ permissionFlagMap })).toBe(true);
  });

  it('should grant access when the member has the required permission', () => {
    expect(
      hasSettingsRequiredAccess({
        requiredAccess: { permissionFlag: PermissionFlagType.SECURITY },
        permissionFlagMap,
      }),
    ).toBe(true);
  });

  it('should deny access when the member lacks the required permission', () => {
    expect(
      hasSettingsRequiredAccess({
        requiredAccess: { permissionFlag: PermissionFlagType.ROLES },
        permissionFlagMap,
      }),
    ).toBe(false);
  });
});
