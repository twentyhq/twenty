import { type MessageDescriptor } from '@lingui/core';
import { SettingsPath } from 'twenty-shared/types';
import { IconCode, IconCreditCard, IconUserCircle } from 'twenty-ui/icon';

import { type SettingsNavigationSection } from '@/settings/hooks/useSettingsNavigationItems';
import { getSettingsPageDefinitionsShownInSidebar } from '@/settings/search/utils/getSettingsPageDefinitionsShownInSidebar';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

const message = (text: string): MessageDescriptor => ({
  id: text,
  message: text,
});

const PAGE_DEFINITIONS: SettingsPageDefinition[] = [
  {
    path: SettingsPath.ProfilePage,
    label: message('Profile'),
    Icon: IconUserCircle,
  },
  {
    path: SettingsPath.Developers,
    label: message('Developers'),
    Icon: IconCode,
  },
  {
    path: SettingsPath.Billing,
    label: message('Billing'),
    Icon: IconCreditCard,
  },
];

describe('getSettingsPageDefinitionsShownInSidebar', () => {
  it('should keep only the pages the settings sidebar shows', () => {
    const navigationSections: SettingsNavigationSection[] = [
      {
        label: 'User',
        items: [
          {
            label: 'Profile',
            path: SettingsPath.ProfilePage,
            Icon: IconUserCircle,
          },
        ],
      },
      {
        label: 'Workspace',
        items: [
          {
            label: 'Developers',
            path: SettingsPath.Developers,
            Icon: IconCode,
            isHidden: true,
          },
        ],
      },
    ];

    expect(
      getSettingsPageDefinitionsShownInSidebar({
        pageDefinitions: PAGE_DEFINITIONS,
        navigationSections,
      }).map(({ path }) => path),
    ).toEqual([SettingsPath.ProfilePage]);
  });
});
