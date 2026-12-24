import { createNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/create-navigation-menu-item.util';
import { deleteNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/delete-navigation-menu-item.util';
import { findNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/find-navigation-menu-items.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { NavigationMenuItemType } from 'twenty-shared/types';

// The seeded Guest role has no application by default, the workspace custom application included
describe('Navigation menu items are hidden by the application they run, not the one that owns them', () => {
  let customObjectNavigationMenuItemId: string;

  beforeAll(async () => {
    const { objects } = await findManyObjectMetadata({
      expectToFail: false,
      input: { filter: {}, paging: { first: 1000 } },
      gqlFields: `
        id
        nameSingular
      `,
    });

    const customObject = objects.find(
      (object: { nameSingular: string }) => object.nameSingular === 'pet',
    );

    jestExpectToBeDefined(customObject);

    const { data } = await createNavigationMenuItem({
      expectToFail: false,
      input: {
        type: NavigationMenuItemType.OBJECT,
        targetObjectMetadataId: customObject.id,
      },
    });

    customObjectNavigationMenuItemId = data.createNavigationMenuItem.id;
  });

  afterAll(async () => {
    await deleteNavigationMenuItem({
      expectToFail: false,
      input: { id: customObjectNavigationMenuItemId },
    });
  });

  it('keeps the sidebar link of a custom object for a role without the custom application', async () => {
    const { data } = await findNavigationMenuItems({
      expectToFail: false,
      input: undefined,
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      gqlFields: 'id',
    });

    expect(data.navigationMenuItems.map(({ id }) => id)).toContain(
      customObjectNavigationMenuItemId,
    );
  });
});
