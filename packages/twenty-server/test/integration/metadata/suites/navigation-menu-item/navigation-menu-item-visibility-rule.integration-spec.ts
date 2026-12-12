import { createNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/create-navigation-menu-item.util';
import { deleteNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/delete-navigation-menu-item.util';
import { findNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/find-navigation-menu-items.util';
import { updateNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/update-navigation-menu-item.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { STANDARD_NAVIGATION_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-navigation-menu-item.constant';

const SALES_ROLE_RULE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
  right: { type: 'LITERAL', value: '20202020-0000-4000-8000-000000000001' },
};

const NAVIGATION_MENU_ITEM_GQL_FIELDS = `
  id
  universalIdentifier
  applicationId
  conditionalAvailability
`;

describe('NavigationMenuItem visibility rule', () => {
  let createdFolderId: string | undefined;

  afterEach(async () => {
    if (isDefined(createdFolderId)) {
      await deleteNavigationMenuItem({
        expectToFail: false,
        input: { id: createdFolderId },
      });
      createdFolderId = undefined;
    }
  });

  it('should store a rule on a workspace folder and clear it', async () => {
    const { data: createData } = await createNavigationMenuItem({
      expectToFail: false,
      input: {
        type: NavigationMenuItemType.FOLDER,
        name: 'Sales',
        conditionalAvailability: SALES_ROLE_RULE,
      },
      gqlFields: NAVIGATION_MENU_ITEM_GQL_FIELDS,
    });

    createdFolderId = createData.createNavigationMenuItem.id;

    expect(createData.createNavigationMenuItem.conditionalAvailability).toEqual(
      SALES_ROLE_RULE,
    );

    const { data: updateData } = await updateNavigationMenuItem({
      expectToFail: false,
      input: {
        id: createdFolderId,
        update: { conditionalAvailability: null },
      },
      gqlFields: NAVIGATION_MENU_ITEM_GQL_FIELDS,
    });

    expect(
      updateData.updateNavigationMenuItem.conditionalAvailability,
    ).toBeNull();
  });

  it('should keep a rule set on a standard item and restore it to everyone', async () => {
    const { data } = await findNavigationMenuItems({
      expectToFail: false,
      input: undefined,
      gqlFields: NAVIGATION_MENU_ITEM_GQL_FIELDS,
    });

    const opportunitiesItem = data.navigationMenuItems.find(
      (navigationMenuItem) =>
        navigationMenuItem.universalIdentifier ===
        STANDARD_NAVIGATION_MENU_ITEMS.allOpportunities.universalIdentifier,
    );

    jestExpectToBeDefined(opportunitiesItem);

    const { data: updateData } = await updateNavigationMenuItem({
      expectToFail: false,
      input: {
        id: opportunitiesItem.id,
        update: { conditionalAvailability: SALES_ROLE_RULE },
      },
      gqlFields: NAVIGATION_MENU_ITEM_GQL_FIELDS,
    });

    expect(updateData.updateNavigationMenuItem).toMatchObject({
      applicationId: opportunitiesItem.applicationId,
      conditionalAvailability: SALES_ROLE_RULE,
    });

    const { data: dataAfterUpdate } = await findNavigationMenuItems({
      expectToFail: false,
      input: undefined,
      gqlFields: NAVIGATION_MENU_ITEM_GQL_FIELDS,
    });

    expect(
      dataAfterUpdate.navigationMenuItems.find(
        (navigationMenuItem) => navigationMenuItem.id === opportunitiesItem.id,
      )?.conditionalAvailability,
    ).toEqual(SALES_ROLE_RULE);

    const { data: clearData } = await updateNavigationMenuItem({
      expectToFail: false,
      input: {
        id: opportunitiesItem.id,
        update: { conditionalAvailability: null },
      },
      gqlFields: NAVIGATION_MENU_ITEM_GQL_FIELDS,
    });

    expect(
      clearData.updateNavigationMenuItem.conditionalAvailability,
    ).toBeNull();
  });

  it('should reject a rule that reads a record field', async () => {
    const { errors } = await createNavigationMenuItem({
      expectToFail: true,
      input: {
        type: NavigationMenuItemType.FOLDER,
        name: 'Large accounts',
        conditionalAvailability: {
          type: 'COMPARISON',
          operator: 'GREATER_THAN',
          left: {
            type: 'FIELD',
            record: 'currentRecord',
            fieldUniversalIdentifier: '20202020-0000-4000-8000-000000000002',
          },
          right: { type: 'LITERAL', value: 1000 },
        },
      },
      gqlFields: NAVIGATION_MENU_ITEM_GQL_FIELDS,
    });

    expect(errors?.[0]?.extensions?.userFriendlyMessage).toBe(
      '"currentRecord" cannot be used in this visibility restriction',
    );
  });
});
