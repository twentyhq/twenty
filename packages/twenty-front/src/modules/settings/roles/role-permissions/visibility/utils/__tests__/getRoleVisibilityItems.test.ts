import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { NavigationMenuItemType, PageLayoutType } from 'twenty-shared/types';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getRoleVisibilityItems } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityItems';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const SALES_REP = '20202020-0000-4000-8000-000000000001';
const SALES_MANAGER = '20202020-0000-4000-8000-000000000002';

const ROLE_IS_SALES_REP: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
  right: { type: 'LITERAL', value: SALES_REP },
};

const ROLE_IS_NOT_SALES_REP: ConditionalEvaluationNode = {
  ...ROLE_IS_SALES_REP,
  operator: 'NOT_EQUAL',
};

const OPPORTUNITY_OBJECT = {
  id: 'opportunity-object',
  labelSingular: 'Opportunity',
  labelPlural: 'Opportunities',
  nameSingular: 'opportunity',
};

const NAVIGATION_MENU_ITEM_DEFAULTS = {
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('getRoleVisibilityItems', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  it('lists every kind of item whose rule names the role, with where it shows', () => {
    const items = getRoleVisibilityItems({
      roleUniversalIdentifier: SALES_REP,
      allRoleUniversalIdentifiers: [SALES_REP, SALES_MANAGER],
      commandMenuItems: [
        {
          id: 'enrich-command',
          label: 'Enrich opportunity',
          icon: 'IconSparkles',
          conditionalAvailability: ROLE_IS_NOT_SALES_REP,
          availabilityObjectMetadataId: OPPORTUNITY_OBJECT.id,
        },
        {
          id: 'global-command',
          label: 'Open forecast',
          icon: null,
          conditionalAvailability: ROLE_IS_SALES_REP,
          availabilityObjectMetadataId: null,
        },
        {
          id: 'unrelated-command',
          label: 'Export',
          icon: null,
          conditionalAvailability: null,
          availabilityObjectMetadataId: null,
        },
      ],
      navigationMenuItems: [
        {
          ...NAVIGATION_MENU_ITEM_DEFAULTS,
          id: 'sales-folder',
          type: NavigationMenuItemType.FOLDER,
          name: 'Sales',
          position: 0,
        },
        {
          ...NAVIGATION_MENU_ITEM_DEFAULTS,
          id: 'pipeline-link',
          type: NavigationMenuItemType.LINK,
          name: 'Pipeline review',
          link: 'https://example.com',
          parentId: 'sales-folder',
          position: 1,
          conditionalAvailability: ROLE_IS_NOT_SALES_REP,
        },
        {
          ...NAVIGATION_MENU_ITEM_DEFAULTS,
          id: 'favorite-link',
          type: NavigationMenuItemType.LINK,
          name: 'My favorite',
          link: 'https://example.com',
          userWorkspaceId: 'user-workspace',
          position: 2,
          conditionalAvailability: ROLE_IS_SALES_REP,
        },
      ],
      pageLayouts: [
        {
          name: 'Opportunity record page',
          type: PageLayoutType.RECORD_PAGE,
          objectMetadataId: OPPORTUNITY_OBJECT.id,
          tabs: [
            {
              id: 'deal-desk-tab',
              title: 'Deal desk',
              icon: 'IconBriefcase',
              conditionalAvailability: ROLE_IS_SALES_REP,
              widgets: [
                {
                  id: 'forecast-widget',
                  title: 'Forecast',
                  conditionalAvailability: ROLE_IS_SALES_REP,
                },
                {
                  id: 'notes-widget',
                  title: 'Notes',
                  conditionalAvailability: null,
                },
              ],
            },
          ],
        },
      ],
      objectMetadataItems: [OPPORTUNITY_OBJECT],
      views: [],
    });

    expect(
      items.map(({ id, kind, name, icon, where, rule }) => ({
        id,
        kind,
        name,
        icon,
        where,
        rule: rule.type,
      })),
    ).toEqual([
      {
        id: 'deal-desk-tab',
        kind: 'pageLayoutTab',
        name: 'Deal desk',
        icon: 'IconBriefcase',
        where: 'Tab · Opportunity page',
        rule: 'shownOnlyToRole',
      },
      {
        id: 'enrich-command',
        kind: 'commandMenuItem',
        name: 'Enrich opportunity',
        icon: 'IconSparkles',
        where: 'Command menu · Opportunities',
        rule: 'hiddenFromRole',
      },
      {
        id: 'forecast-widget',
        kind: 'pageLayoutWidget',
        name: 'Forecast',
        icon: null,
        where: 'Widget · Opportunity page',
        rule: 'shownOnlyToRole',
      },
      {
        id: 'global-command',
        kind: 'commandMenuItem',
        name: 'Open forecast',
        icon: null,
        where: 'Command menu · Everywhere',
        rule: 'shownOnlyToRole',
      },
      {
        id: 'pipeline-link',
        kind: 'navigationMenuItem',
        name: 'Pipeline review',
        icon: null,
        where: 'Sidebar · Sales',
        rule: 'hiddenFromRole',
      },
    ]);
  });
});
