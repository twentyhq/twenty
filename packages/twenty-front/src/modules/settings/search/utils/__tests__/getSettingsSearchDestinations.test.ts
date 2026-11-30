import { createWorkspaceRouteObjects } from '@/app/routing/utils/createWorkspaceRouteObjects';
import { type SettingsSearchAvailability } from '@/settings/search/types/SettingsSearchAvailability';
import { getSettingsSearchDestinations } from '@/settings/search/utils/getSettingsSearchDestinations';
import { searchSettingsDestinations } from '@/settings/search/utils/searchSettingsDestinations';
import { i18n } from '@lingui/core';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { buildRecordFromKeysWithSameValue } from '~/utils/array/buildRecordFromKeysWithSameValue';

const ALL_PERMISSIONS = buildRecordFromKeysWithSameValue(
  Object.values(PermissionFlagType),
  true,
);

const FULL_AVAILABILITY: SettingsSearchAvailability = {
  permissionFlagMap: ALL_PERMISSIONS,
  featureFlagsMap: {},
  isBillingEnabled: true,
  objectMetadataItems: [
    {
      nameSingular: 'person',
      namePlural: 'people',
      labelPlural: 'People',
      labelSingular: 'Person',
      isRemote: false,
    },
    {
      nameSingular: 'company',
      namePlural: 'companies',
      labelPlural: 'Companies',
      labelSingular: 'Company',
      isRemote: false,
    },
    {
      nameSingular: 'pet',
      namePlural: 'pets',
      labelPlural: 'Pets',
      labelSingular: 'Pet',
      isRemote: false,
    },
    {
      nameSingular: 'dashboard',
      namePlural: 'dashboards',
      labelPlural: 'Dashboards',
      labelSingular: 'Dashboard',
      isRemote: false,
    },
  ],
};

const getDestinations = (availability = FULL_AVAILABILITY) =>
  getSettingsSearchDestinations({
    routeObjects: createWorkspaceRouteObjects({}),
    availability,
    i18n,
  });

const getTitles = (destinations: ReturnType<typeof getDestinations>) =>
  destinations.map((destination) => destination.title);

describe('getSettingsSearchDestinations', () => {
  it('builds destinations from the settings route definitions', () => {
    expect(getDestinations()).toContainEqual({
      id: 'settings-search-/settings/billing/limits',
      path: '/settings/billing/limits',
      title: 'Limits',
      breadcrumbs: ['Workspace', 'Billing'],
      keywords: ['Usage limits'],
    });
  });

  it('drops destinations whose route guard denies the permission', () => {
    const titles = getTitles(
      getDestinations({
        ...FULL_AVAILABILITY,
        permissionFlagMap: {
          ...ALL_PERMISSIONS,
          [PermissionFlagType.DATA_MODEL]: false,
        },
      }),
    );

    expect(titles).not.toContain('Data model');
    expect(titles).toContain('Members');
  });

  it('keeps breadcrumbs of a parent the member cannot open', () => {
    const destinations = getDestinations({
      ...FULL_AVAILABILITY,
      permissionFlagMap: {
        ...ALL_PERMISSIONS,
        [PermissionFlagType.BILLING]: false,
      },
    });

    expect(getTitles(destinations)).not.toContain('Billing');
    expect(
      destinations.find((destination) => destination.title === 'Limits')
        ?.breadcrumbs,
    ).toEqual(['Workspace', 'Billing']);
  });

  it('hides billing destinations when billing is disabled', () => {
    expect(getDestinations().map(({ path }) => path)).toContain(
      '/settings/billing/limits',
    );

    const paths = getDestinations({
      ...FULL_AVAILABILITY,
      isBillingEnabled: false,
    }).map(({ path }) => path);

    expect(
      paths.filter((path) => path.startsWith('/settings/billing')),
    ).toEqual([]);
  });

  it('lists the admin panel only when its routes exist', () => {
    const getAdminTitles = (isAdminPageEnabled: boolean) =>
      getTitles(
        getSettingsSearchDestinations({
          routeObjects: createWorkspaceRouteObjects({ isAdminPageEnabled }),
          availability: FULL_AVAILABILITY,
          i18n,
        }),
      );

    expect(getAdminTitles(false)).not.toContain('Admin Panel');
    expect(getAdminTitles(true)).toContain('Admin Panel');
  });

  it('skips routes excluded from search', () => {
    expect(getDestinations().map(({ path }) => path)).not.toContain(
      '/settings/objects/new',
    );
  });

  it('lists tabs as deep links under their page', () => {
    expect(getDestinations()).toContainEqual({
      id: 'settings-search-/settings/members#roles',
      path: '/settings/members#roles',
      title: 'Roles',
      breadcrumbs: ['Workspace', 'Members'],
      keywords: [],
    });
  });

  it('applies the tab permission on top of the page guard', () => {
    const paths = getDestinations({
      ...FULL_AVAILABILITY,
      permissionFlagMap: {
        ...ALL_PERMISSIONS,
        [PermissionFlagType.ROLES]: false,
      },
    }).map(({ path }) => path);

    expect(paths).toContain('/settings/members#invite');
    expect(paths).not.toContain('/settings/members#roles');
  });

  it('folds the default tab into its page and opens it', () => {
    const membersDestinations = getDestinations().filter(({ path }) =>
      path.startsWith('/settings/members#team'),
    );

    expect(membersDestinations).toHaveLength(1);
    expect(membersDestinations[0]).toMatchObject({
      title: 'Members',
      pathWithoutDefaultTab: '/settings/members',
      keywords: ['Team'],
    });
  });

  it('expands object pages for every object, custom ones included', () => {
    expect(getDestinations()).toEqual(
      expect.arrayContaining([
        {
          id: 'settings-search-/settings/objects/pets',
          path: '/settings/objects/pets#fields',
          pathWithoutDefaultTab: '/settings/objects/pets',
          title: 'Pets',
          breadcrumbs: ['Workspace', 'Data model'],
          keywords: ['Pet', 'Fields'],
          objectNamePlural: 'pets',
        },
        {
          id: 'settings-search-/settings/objects/pets#settings',
          path: '/settings/objects/pets#settings',
          title: 'Settings',
          breadcrumbs: ['Workspace', 'Data model', 'Pets'],
          keywords: ['Pet'],
          objectNamePlural: 'pets',
        },
        {
          id: 'settings-search-/settings/objects/pets#settings/validation-rules',
          path: '/settings/objects/pets#settings/validation-rules',
          title: 'Validation rules',
          breadcrumbs: ['Workspace', 'Data model', 'Pets', 'Settings'],
          keywords: ['Pet'],
          objectNamePlural: 'pets',
        },
        {
          id: 'settings-search-/settings/objects/people/object-translations',
          path: '/settings/objects/people/object-translations',
          title: 'Translations',
          breadcrumbs: ['Workspace', 'Data model', 'People'],
          keywords: ['Edit translations', 'Person'],
          objectNamePlural: 'people',
        },
      ]),
    );
  });

  it.each([
    ['usage limit', '/settings/billing/limits'],
    ['roles', '/settings/members#roles'],
    ['companies', '/settings/objects/companies#fields'],
    ['person validation', '/settings/objects/people#settings/validation-rules'],
    ['people relations', '/settings/objects/people#fields/relations'],
    ['people layout', '/settings/objects/people#layout'],
    ['people translation', '/settings/objects/people/object-translations'],
    ['person translation', '/settings/objects/people/object-translations'],
  ])('ranks the expected destination first for "%s"', (search, path) => {
    expect(
      searchSettingsDestinations({ destinations: getDestinations(), search })[0]
        ?.path,
    ).toBe(path);
  });

  it('skips tabs the object page hides for that object', () => {
    const paths = getDestinations().map(({ path }) => path);

    expect(paths).toContain('/settings/objects/people#layout');
    expect(paths).not.toContain('/settings/objects/dashboards#layout');
  });

  it('applies the section permission on top of its tab', () => {
    const getPaths = (permissionFlagMap: typeof ALL_PERMISSIONS) =>
      getDestinations({ ...FULL_AVAILABILITY, permissionFlagMap }).map(
        ({ path }) => path,
      );

    expect(getPaths(ALL_PERMISSIONS)).toContain(
      '/settings/objects/people#settings/related-records',
    );
    expect(
      getPaths({ ...ALL_PERMISSIONS, [PermissionFlagType.ROLES]: false }),
    ).not.toContain('/settings/objects/people#settings/related-records');
  });

  it('applies the tab feature flag on top of the page guard', () => {
    const getAiTabIds = (featureFlagsMap: Record<string, boolean>) =>
      getDestinations({ ...FULL_AVAILABILITY, featureFlagsMap })
        .map(({ id }) => id)
        .filter((id) => id.startsWith('settings-search-/settings/ai#'));

    expect(getAiTabIds({})).not.toContain('settings-search-/settings/ai#mcp');
    expect(getAiTabIds({})).toContain('settings-search-/settings/ai#models');
    expect(getAiTabIds({ IS_AI_CHAT_INBOX_ENABLED: true })).toContain(
      'settings-search-/settings/ai#mcp',
    );
  });
});
