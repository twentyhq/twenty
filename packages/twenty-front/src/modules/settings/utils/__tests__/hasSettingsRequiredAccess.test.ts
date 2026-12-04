import { hasSettingsRequiredAccess } from '@/settings/utils/hasSettingsRequiredAccess';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const permissionFlagMap = Object.fromEntries(
  Object.values(PermissionFlagType).map((permissionFlag) => [
    permissionFlag,
    permissionFlag === PermissionFlagType.SECURITY,
  ]),
) as Record<PermissionFlagType, boolean>;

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
