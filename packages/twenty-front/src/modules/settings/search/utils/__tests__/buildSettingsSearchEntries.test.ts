import { type MessageDescriptor } from '@lingui/core';
import { SettingsPath } from 'twenty-shared/types';
import { IconApi, IconCode, IconHierarchy, IconWebhook } from 'twenty-ui/icon';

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
      sections: { webhooks: { label: message('Webhooks') } },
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
      entries.map(({ kind, label, breadcrumb, keywords, link }) => ({
        kind,
        label,
        breadcrumb,
        keywords,
        link,
      })),
    ).toEqual([
      {
        kind: 'page',
        label: 'Developers',
        breadcrumb: [],
        keywords: [],
        link: '/settings/developers',
      },
      {
        kind: 'tab',
        label: 'API',
        breadcrumb: ['Developers'],
        keywords: [],
        link: '/settings/developers#api',
      },
      {
        kind: 'section',
        label: 'Documentation',
        breadcrumb: ['Developers', 'API'],
        keywords: [],
        link: '/settings/developers#api/documentation',
      },
      {
        kind: 'section',
        label: 'API Keys',
        breadcrumb: ['Developers', 'API'],
        keywords: ['tokens'],
        link: '/settings/developers#api/api-keys',
      },
      {
        kind: 'tab',
        label: 'Webhooks',
        breadcrumb: ['Developers'],
        keywords: [],
        link: '/settings/developers#webhooks',
      },
    ]);
  });

  it('should show the tab icon on tab entries and the page icon on the others', () => {
    const entries = buildSettingsSearchEntries({
      pageDefinitions: [DEVELOPERS_PAGE],
      translate,
    });

    expect(entries.map(({ label, Icon }) => ({ label, Icon }))).toEqual([
      { label: 'Developers', Icon: IconCode },
      { label: 'API', Icon: IconApi },
      { label: 'Documentation', Icon: IconCode },
      { label: 'API Keys', Icon: IconCode },
      { label: 'Webhooks', Icon: IconWebhook },
    ]);
  });

  it('should skip a tab or section that repeats the label of its parent', () => {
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
              sections: { name: { label: message('Name') } },
            },
          },
        },
      ],
      translate,
    });

    expect(
      entries.map(({ label, breadcrumb, link }) => ({
        label,
        breadcrumb,
        link,
      })),
    ).toEqual([
      { label: 'General', breadcrumb: [], link: '/settings/general' },
      {
        label: 'Name',
        breadcrumb: ['General'],
        link: '/settings/general#general/name',
      },
    ]);
  });

  it('should link sections of a page without tabs to their anchor', () => {
    const entries = buildSettingsSearchEntries({
      pageDefinitions: [
        {
          path: SettingsPath.Objects,
          label: message('Data model'),
          Icon: IconHierarchy,
          sections: { objects: { label: message('Objects') } },
        },
      ],
      translate,
    });

    expect(entries[1]).toMatchObject({
      kind: 'section',
      label: 'Objects',
      breadcrumb: ['Data model'],
      link: '/settings/objects#/objects',
    });
  });
});
