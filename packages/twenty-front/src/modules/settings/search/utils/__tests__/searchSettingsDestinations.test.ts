import { type SettingsSearchDestination } from '@/settings/search/types/SettingsSearchDestination';
import { searchSettingsDestinations } from '@/settings/search/utils/searchSettingsDestinations';

const createDestination = ({
  title,
  breadcrumbs,
  keywords = [],
}: Pick<SettingsSearchDestination, 'title' | 'breadcrumbs'> &
  Partial<
    Pick<SettingsSearchDestination, 'keywords'>
  >): SettingsSearchDestination => ({
  id: [...breadcrumbs, title].join('/'),
  path: `/settings/${title}`,
  title,
  breadcrumbs,
  keywords,
});

const DESTINATIONS = [
  createDestination({ title: 'Billing', breadcrumbs: ['Workspace'] }),
  createDestination({ title: 'Usage', breadcrumbs: ['Workspace', 'Billing'] }),
  createDestination({
    title: 'Limits',
    breadcrumbs: ['Workspace', 'Billing'],
    keywords: ['Usage limits'],
  }),
  createDestination({ title: 'Data model', breadcrumbs: ['Workspace'] }),
  createDestination({
    title: 'People',
    breadcrumbs: ['Workspace', 'Data model'],
  }),
  createDestination({
    title: 'Translations',
    breadcrumbs: ['Workspace', 'Data model', 'People'],
  }),
  createDestination({
    title: 'Translations',
    breadcrumbs: ['Workspace', 'Data model', 'Companies'],
  }),
];

const search = (query: string) =>
  searchSettingsDestinations({ destinations: DESTINATIONS, search: query }).map(
    ({ id }) => id,
  );

describe('searchSettingsDestinations', () => {
  it('returns nothing for an empty search', () => {
    expect(search('  ')).toEqual([]);
  });

  it('matches words across title, breadcrumbs and keywords', () => {
    expect(search('usage limit')).toEqual(['Workspace/Billing/Limits']);
    expect(search('people translation')).toEqual([
      'Workspace/Data model/People/Translations',
    ]);
  });

  it('ranks title matches above breadcrumb matches, shallow first', () => {
    expect(search('billing')).toEqual([
      'Workspace/Billing',
      'Workspace/Billing/Usage',
      'Workspace/Billing/Limits',
    ]);
  });

  it('weighs match quality above field and breaks ties shallow first', () => {
    const rank = (query: string, destinations: SettingsSearchDestination[]) =>
      searchSettingsDestinations({ destinations, search: query }).map(
        ({ id }) => id,
      );

    expect(
      rank('roles', [
        createDestination({ title: 'Roles', breadcrumbs: ['A', 'B'] }),
        createDestination({ title: 'Roles', breadcrumbs: ['A'] }),
      ]),
    ).toEqual(['A/Roles', 'A/B/Roles']);
    expect(
      rank('model', [
        createDestination({ title: 'Remodeling', breadcrumbs: [] }),
        createDestination({ title: 'Fields', breadcrumbs: ['Model'] }),
      ]),
    ).toEqual(['Model/Fields', 'Remodeling']);
    expect(
      rank('domain', [
        createDestination({ title: 'Domein', breadcrumbs: [] }),
        createDestination({
          title: 'Hosting',
          breadcrumbs: [],
          keywords: ['Domain'],
        }),
      ]),
    ).toEqual(['Hosting', 'Domein']);
  });

  it('tolerates one typo in words of five letters or more', () => {
    expect(search('limts')).toEqual(['Workspace/Billing/Limits']);
    expect(search('people translaton')).toEqual([
      'Workspace/Data model/People/Translations',
    ]);
    expect(search('people transslation')).toEqual([
      'Workspace/Data model/People/Translations',
    ]);
    expect(search('date')).toEqual([]);
  });

  it('matches inside words for scripts written without spaces', () => {
    expect(
      searchSettingsDestinations({
        destinations: [
          createDestination({ title: '数据模型', breadcrumbs: ['工作区'] }),
        ],
        search: '模型',
      }),
    ).toHaveLength(1);
  });

  it('ignores case and accents', () => {
    expect(search('PÉOPLE')[0]).toBe('Workspace/Data model/People');
  });

  it('requires every word to match', () => {
    expect(search('billing people')).toEqual([]);
  });

  it("boosts the current object's settings", () => {
    const translations = DESTINATIONS.filter(
      ({ title }) => title === 'Translations',
    ).map((destination) => ({
      ...destination,
      objectNamePlural: destination.breadcrumbs.at(-1)?.toLowerCase(),
    }));

    const searchTranslations = (boostedObjectNamePlural?: string) =>
      searchSettingsDestinations({
        destinations: translations,
        search: 'translations',
        boostedObjectNamePlural,
      }).map(({ objectNamePlural }) => objectNamePlural);

    expect(searchTranslations()).toEqual(['people', 'companies']);
    expect(searchTranslations('companies')).toEqual(['companies', 'people']);
  });

  it('never ranks a boosted breadcrumb match above a better title match', () => {
    expect(
      searchSettingsDestinations({
        destinations: [
          {
            ...createDestination({
              title: 'Companies',
              breadcrumbs: ['Workspace', 'Data model'],
            }),
            objectNamePlural: 'companies',
          },
          createDestination({
            title: 'Data model',
            breadcrumbs: ['Workspace'],
          }),
        ],
        search: 'data model',
        boostedObjectNamePlural: 'companies',
      }).map(({ title }) => title),
    ).toEqual(['Data model', 'Companies']);
  });
});
