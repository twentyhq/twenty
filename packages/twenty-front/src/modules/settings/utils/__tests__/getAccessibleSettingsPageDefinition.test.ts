import { SettingsPath } from 'twenty-shared/types';
import { IconAppWindow } from 'twenty-ui/icon';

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
