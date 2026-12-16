import { type MessageDescriptor } from '@lingui/core';
import { IconKey, IconSettings2 } from 'twenty-ui/icon';

import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { filterSettingsTabs } from '@/settings/utils/filterSettingsTabs';

const message = (text: string): MessageDescriptor => ({
  id: text,
  message: text,
});

const TABS: Record<string, SettingsTabDefinition> = {
  general: {
    label: message('General'),
    Icon: IconSettings2,
    sections: {
      picture: { label: message('Picture') },
      name: { label: message('Name') },
    },
  },
  security: {
    label: message('Security'),
    Icon: IconKey,
    sections: {
      sso: { label: message('SSO') },
    },
  },
};

const getSectionIdsByTabId = (tabs: Record<string, SettingsTabDefinition>) =>
  Object.fromEntries(
    Object.entries(tabs).map(([tabId, tab]) => [
      tabId,
      Object.keys(tab.sections ?? {}),
    ]),
  );

describe('filterSettingsTabs', () => {
  it('should keep every tab and section the predicate keeps', () => {
    expect(
      getSectionIdsByTabId(
        filterSettingsTabs({ tabs: TABS, isKept: () => true }),
      ),
    ).toEqual({ general: ['picture', 'name'], security: ['sso'] });
  });

  it('should drop tabs and sections by their id', () => {
    expect(
      getSectionIdsByTabId(
        filterSettingsTabs({
          tabs: TABS,
          isKept: ({ id }) => id !== 'security' && id !== 'picture',
        }),
      ),
    ).toEqual({ general: ['name'] });
  });

  it('should drop tabs and sections by their definition', () => {
    expect(
      getSectionIdsByTabId(
        filterSettingsTabs({
          tabs: TABS,
          isKept: ({ tabOrSection }) => tabOrSection.label.message !== 'Name',
        }),
      ),
    ).toEqual({ general: ['picture'], security: ['sso'] });
  });
});
