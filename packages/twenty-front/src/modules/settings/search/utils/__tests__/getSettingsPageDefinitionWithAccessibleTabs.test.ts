import { type MessageDescriptor } from '@lingui/core';
import { SettingsPath } from 'twenty-shared/types';
import { IconKey, IconSettings2 } from 'twenty-ui/icon';

import { getSettingsPageDefinitionWithAccessibleTabs } from '@/settings/search/utils/getSettingsPageDefinitionWithAccessibleTabs';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const message = (text: string): MessageDescriptor => ({
  id: text,
  message: text,
});

const GENERAL_PAGE: SettingsPageDefinition = {
  path: SettingsPath.General,
  label: message('General'),
  Icon: IconSettings2,
  tabs: {
    general: { label: message('General'), Icon: IconSettings2 },
    security: {
      label: message('Security'),
      Icon: IconKey,
      requiredAccess: { permissionFlag: PermissionFlagType.SECURITY },
    },
  },
};

describe('getSettingsPageDefinitionWithAccessibleTabs', () => {
  it('should keep a tab whose required access the user has', () => {
    const pageDefinition = getSettingsPageDefinitionWithAccessibleTabs({
      pageDefinition: GENERAL_PAGE,
      hasRequiredAccess: () => true,
    });

    expect(Object.keys(pageDefinition.tabs ?? {})).toEqual([
      'general',
      'security',
    ]);
  });

  it('should drop a tab whose required access the user lacks', () => {
    const pageDefinition = getSettingsPageDefinitionWithAccessibleTabs({
      pageDefinition: GENERAL_PAGE,
      hasRequiredAccess: ({ requiredAccess }) =>
        requiredAccess?.permissionFlag !== PermissionFlagType.SECURITY,
    });

    expect(Object.keys(pageDefinition.tabs ?? {})).toEqual(['general']);
  });

  it('should return a page without tabs unchanged', () => {
    const pageWithoutTabs: SettingsPageDefinition = {
      path: SettingsPath.Layout,
      label: message('Layout'),
      Icon: IconSettings2,
    };

    expect(
      getSettingsPageDefinitionWithAccessibleTabs({
        pageDefinition: pageWithoutTabs,
        hasRequiredAccess: () => false,
      }),
    ).toBe(pageWithoutTabs);
  });
});
