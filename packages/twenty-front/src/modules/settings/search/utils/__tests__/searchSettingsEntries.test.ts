import { IconCode } from 'twenty-ui/icon';

import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { searchSettingsEntries } from '@/settings/search/utils/searchSettingsEntries';

const buildEntry = ({
  label,
  keywords = [],
  breadcrumb = [],
}: Pick<SettingsSearchEntry, 'label'> &
  Partial<
    Pick<SettingsSearchEntry, 'keywords' | 'breadcrumb'>
  >): SettingsSearchEntry => ({
  id: [...breadcrumb, label].join('/'),
  label,
  keywords,
  breadcrumb,
  Icon: IconCode,
  link: '/settings',
});

const ENTRIES = [
  buildEntry({ label: 'Developers' }),
  buildEntry({ label: 'API', breadcrumb: ['Developers'] }),
  buildEntry({ label: 'Documentation', breadcrumb: ['Developers', 'API'] }),
  buildEntry({
    label: 'API Keys',
    keywords: ['tokens', 'authentication'],
    breadcrumb: ['Developers', 'API'],
  }),
  buildEntry({ label: 'Webhooks', breadcrumb: ['Developers'] }),
  buildEntry({ label: 'Subdomain', breadcrumb: ['General'] }),
  buildEntry({
    label: 'Allowed email domains',
    breadcrumb: ['General', 'Security'],
  }),
  buildEntry({ label: 'Langue', breadcrumb: ['Expérience'] }),
];

const searchLabels = (search: string, entries = ENTRIES) =>
  searchSettingsEntries({ entries, search }).map(({ label }) => label);

describe('searchSettingsEntries', () => {
  it('should return nothing for a blank search', () => {
    expect(searchLabels('   ')).toEqual([]);
  });

  it('should rank an exact label first, then labels starting with the search', () => {
    expect(searchLabels('api')).toEqual(['API', 'API Keys']);
  });

  it('should require every word of the search to match', () => {
    expect(searchLabels('api keys')).toEqual(['API Keys']);
  });

  it('should find an entry through its keywords', () => {
    expect(searchLabels('tokens')).toEqual(['API Keys']);
  });

  it('should not list children that only match through their breadcrumb', () => {
    expect(searchLabels('developers')).toEqual(['Developers']);
  });

  it('should use the breadcrumb to narrow a search that also matches the label', () => {
    expect(searchLabels('developers webhooks')).toEqual(['Webhooks']);
  });

  it('should match breadcrumb keywords like the breadcrumb, without listing children on them alone', () => {
    const entries = [
      buildEntry({ label: 'Companies', keywords: ['Company'] }),
      {
        ...buildEntry({ label: 'Relations', breadcrumb: ['Companies'] }),
        breadcrumbKeywords: ['Company'],
      },
    ];

    expect(searchLabels('company relations', entries)).toEqual(['Relations']);
    expect(searchLabels('company', entries)).toEqual(['Companies']);
  });

  it('should only match the breadcrumb at the start of a word', () => {
    expect(searchLabels('webhooks lop')).toEqual([]);
  });

  it('should rank a match at a word start above a match inside a word', () => {
    expect(searchLabels('domain')).toEqual([
      'Allowed email domains',
      'Subdomain',
    ]);
  });

  it('should treat a letter outside the basic plane before the match as part of the word', () => {
    expect(
      searchLabels('key', [
        buildEntry({ label: 'a𐐀key' }),
        buildEntry({ label: 'Allowed key' }),
      ]),
    ).toEqual(['Allowed key', 'a𐐀key']);
  });

  it('should treat a combining mark before the match as part of the word', () => {
    expect(
      searchLabels('ट', [
        buildEntry({ label: 'सेटिंग' }),
        buildEntry({ label: 'नया टोकन' }),
      ]),
    ).toEqual(['नया टोकन', 'सेटिंग']);
  });

  it('should ignore case and accents', () => {
    expect(searchLabels('LANGUE expe')).toEqual(['Langue']);
  });
});
