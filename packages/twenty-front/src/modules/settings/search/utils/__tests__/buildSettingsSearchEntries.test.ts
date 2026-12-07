import { type MessageDescriptor } from '@lingui/core';
import { SettingsPath } from 'twenty-shared/types';
import { IconApi, IconCode, IconWebhook } from 'twenty-ui/icon';

import { buildSettingsSearchEntries } from '@/settings/search/utils/buildSettingsSearchEntries';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

const message = (text: string): MessageDescriptor => ({
  id: text,
  message: text,
});

const translate = (descriptor: MessageDescriptor) => descriptor.message ?? '';

const DEVELOPERS_PAGE: SettingsPageDefinition = {
  path: SettingsPath.Developers,
  label: message('Developers'),
  Icon: IconCode,
  tabs: {
    api: {
      label: message('API'),
      Icon: IconApi,
      sections: {
        documentation: { label: message('Documentation') },
        'api-keys': {
          label: message('API Keys'),
          keywords: [message('tokens')],
        },
      },
    },
    webhooks: {
      label: message('Webhooks'),
      Icon: IconWebhook,
      sections: {
        webhooks: {
          label: message('Webhooks'),
          keywords: [message('callbacks')],
        },
      },
    },
  },
};

describe('buildSettingsSearchEntries', () => {
  it('should index the page, its tabs and their sections with links to each of them', () => {
    const entries = buildSettingsSearchEntries({
      pageDefinitions: [DEVELOPERS_PAGE],
      translate,
    });

    expect(
      entries.map(({ label, breadcrumb, keywords, Icon, link }) => ({
        label,
        breadcrumb,
        keywords,
        Icon,
        link,
      })),
    ).toEqual([
      {
        label: 'Developers',
        breadcrumb: [],
        keywords: [],
        Icon: IconCode,
        link: '/settings/developers',
      },
      {
        label: 'API',
        breadcrumb: ['Developers'],
        keywords: [],
        Icon: IconApi,
        link: '/settings/developers#api',
      },
      {
        label: 'Documentation',
        breadcrumb: ['Developers', 'API'],
        keywords: [],
        Icon: IconCode,
        link: '/settings/developers#api/documentation',
      },
      {
        label: 'API Keys',
        breadcrumb: ['Developers', 'API'],
        keywords: ['tokens'],
        Icon: IconCode,
        link: '/settings/developers#api/api-keys',
      },
      {
        label: 'Webhooks',
        breadcrumb: ['Developers'],
        keywords: ['callbacks'],
        Icon: IconWebhook,
        link: '/settings/developers#webhooks',
      },
    ]);
  });

  it('should index a tab with its own keywords', () => {
    const entries = buildSettingsSearchEntries({
      pageDefinitions: [
        {
          path: SettingsPath.AdminPanel,
          label: message('Admin Panel'),
          Icon: IconCode,
          tabs: {
            'config-variables': {
              label: message('Config'),
              Icon: IconApi,
              keywords: [message('Config Variables')],
            },
          },
        },
      ],
      translate,
    });

    expect(
      entries.map(({ label, keywords, link }) => ({ label, keywords, link })),
    ).toEqual([
      { label: 'Admin Panel', keywords: [], link: '/settings/admin-panel' },
      {
        label: 'Config',
        keywords: ['Config Variables'],
        link: '/settings/admin-panel#config-variables',
      },
    ]);
  });

  it('should skip a tab that repeats the page label, keep its sections under the page and move a repeated section keywords to the page', () => {
    const entries = buildSettingsSearchEntries({
      pageDefinitions: [
        {
          path: SettingsPath.General,
          label: message('General'),
          Icon: IconCode,
          tabs: {
            general: {
              label: message('General'),
              Icon: IconCode,
              sections: {
                general: {
                  label: message('General'),
                  keywords: [message('workspace')],
                },
                name: { label: message('Name') },
              },
            },
          },
        },
      ],
      translate,
    });

    expect(
      entries.map(({ label, breadcrumb, keywords, link }) => ({
        label,
        breadcrumb,
        keywords,
        link,
      })),
    ).toEqual([
      {
        label: 'General',
        breadcrumb: [],
        keywords: ['workspace'],
        link: '/settings/general',
      },
      {
        label: 'Name',
        breadcrumb: ['General'],
        keywords: [],
        link: '/settings/general#general/name',
      },
    ]);
  });
});
