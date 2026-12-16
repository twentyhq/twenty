import { SettingsPath } from 'twenty-shared/types';
import { IconCode, IconHierarchy, IconSettings2 } from 'twenty-ui/icon';

import { getSettingsNavigationItemForPath } from '@/ai-chat/message-content/utils/getSettingsNavigationItemForPath';
import { type SettingsNavigationSection } from '@/settings/hooks/useSettingsNavigationItems';

const settingsNavigationSections: SettingsNavigationSection[] = [
  {
    label: 'Workspace',
    items: [
      { label: 'General', path: SettingsPath.General, Icon: IconSettings2 },
      {
        label: 'Data model',
        path: SettingsPath.Objects,
        Icon: IconHierarchy,
        subItems: [
          {
            label: 'Developers',
            path: SettingsPath.Developers,
            Icon: IconCode,
          },
        ],
      },
    ],
  },
];

describe('getSettingsNavigationItemForPath', () => {
  it('should match a sub page to its section', () => {
    expect(
      getSettingsNavigationItemForPath({
        path: `/settings/${SettingsPath.Objects}/companies?tab=fields#top`,
        settingsNavigationSections,
      })?.label,
    ).toBe('Data model');
  });

  it('should match sub items', () => {
    expect(
      getSettingsNavigationItemForPath({
        path: `/settings/${SettingsPath.Developers}`,
        settingsNavigationSections,
      })?.label,
    ).toBe('Developers');
  });

  it('should not match a path that only shares a prefix', () => {
    expect(
      getSettingsNavigationItemForPath({
        path: `/settings/${SettingsPath.General}-other`,
        settingsNavigationSections,
      }),
    ).toBeUndefined();
  });
});
