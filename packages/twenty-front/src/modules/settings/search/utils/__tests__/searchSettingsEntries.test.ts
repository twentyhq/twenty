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

  describe('object tabs and sections', () => {
    const buildObjectEntries = ({
      labelPlural,
      labelSingular,
    }: {
      labelPlural: string;
      labelSingular: string;
    }) => [
      buildEntry({
        label: labelPlural,
        keywords: [labelSingular],
        breadcrumb: ['Data model'],
      }),
      ...[
        buildEntry({
          label: 'Fields',
          breadcrumb: ['Data model', labelPlural],
        }),
        buildEntry({
          label: 'Relations',
          breadcrumb: ['Data model', labelPlural, 'Fields'],
        }),
      ].map((entry) => ({
        ...entry,
        objectLabels: [labelPlural, labelSingular],
      })),
    ];

    const OBJECT_ENTRIES = [
      buildEntry({
        label: 'Other',
        keywords: ['Editable Profile Fields'],
        breadcrumb: ['General', 'Security'],
      }),
      ...buildObjectEntries({
        labelPlural: 'Companies',
        labelSingular: 'Company',
      }),
      ...buildObjectEntries({ labelPlural: 'People', labelSingular: 'Person' }),
    ];

    const searchIds = (search: string) =>
      searchSettingsEntries({ entries: OBJECT_ENTRIES, search }).map(
        ({ id }) => id,
      );

    it('should not match them when the search does not name their object', () => {
      expect(searchIds('fields')).toEqual(['General/Security/Other']);
      expect(searchIds('data model relations')).toEqual([]);
    });

    it('should match them when a search word starts the object plural or singular label', () => {
      expect(searchIds('company fields')).toEqual([
        'Data model/Companies/Fields',
      ]);
      expect(searchIds('fields people')).toEqual(['Data model/People/Fields']);
      expect(searchIds('comp relations')).toEqual([
        'Data model/Companies/Fields/Relations',
      ]);
    });

    it('should not match them when the object name only appears inside a word', () => {
      expect(searchIds('ompany fields')).toEqual([]);
    });

    it('should list only the object entry for a search naming just the object', () => {
      expect(searchIds('company')).toEqual(['Data model/Companies']);
      expect(searchIds('companies')).toEqual(['Data model/Companies']);
    });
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
