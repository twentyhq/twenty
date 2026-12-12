import { SettingsPath } from 'twenty-shared/types';
import { IconAppWindow } from 'twenty-ui/icon';

import { SETTINGS_ADMIN_PAGE } from '@/settings/admin-panel/constants/SettingsAdminPage';
import { getAccessibleSettingsPageDefinition } from '@/settings/utils/getAccessibleSettingsPageDefinition';
import { hasSettingsRequiredAccess } from '@/settings/utils/hasSettingsRequiredAccess';
import { SETTINGS_GENERAL_PAGE } from '@/settings/workspace/constants/SettingsGeneralPage';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { buildRecordFromKeysWithSameValue } from '~/utils/array/buildRecordFromKeysWithSameValue';

const buildPermissionFlagMap = (grantedFlags: PermissionFlagType[]) => {
  const permissionFlagMap = buildRecordFromKeysWithSameValue(
    Object.values(PermissionFlagType),
    false,
  );

  for (const grantedFlag of grantedFlags) {
    permissionFlagMap[grantedFlag] = true;
  }

  return permissionFlagMap;
};

const getAccessibleGeneralTabIds = (grantedFlags: PermissionFlagType[]) =>
  Object.keys(
    getAccessibleSettingsPageDefinition({
      pageDefinition: SETTINGS_GENERAL_PAGE,
      hasRequiredAccess: (tab) =>
        hasSettingsRequiredAccess({
          requiredAccess: tab.requiredAccess,
          permissionFlagMap: buildPermissionFlagMap(grantedFlags),
          currentUser: null,
        }),
    }).tabs ?? {},
  );

describe('getAccessibleSettingsPageDefinition', () => {
  it('should keep the General Security tab for a member with the Security permission', () => {
    expect(getAccessibleGeneralTabIds([PermissionFlagType.SECURITY])).toEqual([
      'general',
      'security',
    ]);
  });

  it('should drop the General Security tab for a member without the Security permission', () => {
    expect(getAccessibleGeneralTabIds([])).toEqual(['general']);
  });

  it('should keep only the Admin Panel tabs and sections an impersonating admin can open', () => {
    const accessibleAdminPage = getAccessibleSettingsPageDefinition({
      pageDefinition: SETTINGS_ADMIN_PAGE,
      hasRequiredAccess: (tabOrSection) =>
        hasSettingsRequiredAccess({
          requiredAccess: tabOrSection.requiredAccess,
          permissionFlagMap: buildPermissionFlagMap([]),
          currentUser: { canAccessFullAdminPanel: false, canImpersonate: true },
        }),
    });

    expect(Object.keys(accessibleAdminPage.tabs ?? {})).toEqual(['general']);
    expect(
      Object.keys(accessibleAdminPage.tabs?.general.sections ?? {}),
    ).toEqual(['recent-users', 'top-workspaces']);
  });

  it('should return a page without tabs unchanged', () => {
    const pageWithoutTabs = {
      path: SettingsPath.Layout,
      label: { id: 'Layout', message: 'Layout' },
      Icon: IconAppWindow,
    };

    expect(
      getAccessibleSettingsPageDefinition({
        pageDefinition: pageWithoutTabs,
        hasRequiredAccess: () => false,
      }),
    ).toBe(pageWithoutTabs);
  });
});
