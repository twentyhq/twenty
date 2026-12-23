import { createCommandMenuItem } from 'test/integration/metadata/suites/command-menu-item/utils/create-command-menu-item.util';
import { deleteCommandMenuItem } from 'test/integration/metadata/suites/command-menu-item/utils/delete-command-menu-item.util';
import { findCommandMenuItems } from 'test/integration/metadata/suites/command-menu-item/utils/find-command-menu-items.util';
import { createFrontComponent } from 'test/integration/metadata/suites/front-component/utils/create-front-component.util';
import { deleteFrontComponent } from 'test/integration/metadata/suites/front-component/utils/delete-front-component.util';
import { seedBuiltFrontComponentFile } from 'test/integration/metadata/suites/front-component/utils/seed-built-front-component-file.util';
import { createNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/create-navigation-menu-item.util';
import { deleteNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/delete-navigation-menu-item.util';
import { findNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/find-navigation-menu-items.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';

// The seeded Guest role has no application by default, the workspace custom application included
describe('Menu items are hidden by the application they run, not the one that owns them', () => {
  let cleanupBuiltFile: (() => void) | undefined;
  let customObjectNavigationMenuItemId: string;
  let frontComponentId: string;
  let frontComponentCommandMenuItemId: string;

  beforeAll(async () => {
    const { cleanup } = await seedBuiltFrontComponentFile({
      builtComponentPath: 'src/front-components/index.mjs',
    });

    cleanupBuiltFile = cleanup;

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

    const { data: navigationMenuItemData } = await createNavigationMenuItem({
      expectToFail: false,
      input: {
        type: NavigationMenuItemType.OBJECT,
        targetObjectMetadataId: customObject.id,
      },
    });

    customObjectNavigationMenuItemId =
      navigationMenuItemData.createNavigationMenuItem.id;

    const { data: frontComponentData } = await createFrontComponent({
      expectToFail: false,
      input: {
        name: 'Workspace Front Component',
        componentName: 'WorkspaceFrontComponent',
        sourceComponentPath: 'src/front-components/index.tsx',
        builtComponentPath: 'src/front-components/index.mjs',
        builtComponentChecksum: 'abc123',
      },
    });

    frontComponentId = frontComponentData.createFrontComponent.id;

    const { data: commandMenuItemData } = await createCommandMenuItem({
      expectToFail: false,
      input: {
        frontComponentId,
        engineComponentKey: EngineComponentKey.FRONT_COMPONENT_RENDERER,
        label: 'Workspace Front Component Command',
      },
    });

    frontComponentCommandMenuItemId =
      commandMenuItemData.createCommandMenuItem.id;
  });

  afterAll(async () => {
    await deleteCommandMenuItem({
      expectToFail: false,
      input: { id: frontComponentCommandMenuItemId },
    });
    await deleteFrontComponent({
      expectToFail: false,
      input: { id: frontComponentId },
    });
    await deleteNavigationMenuItem({
      expectToFail: false,
      input: { id: customObjectNavigationMenuItemId },
    });
    cleanupBuiltFile?.();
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

  it('hides a command that opens a front component of an application the role does not allow', async () => {
    const [{ data: guestData }, { data: adminData }] = await Promise.all([
      findCommandMenuItems({
        expectToFail: false,
        input: undefined,
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        gqlFields: 'id',
      }),
      findCommandMenuItems({
        expectToFail: false,
        input: undefined,
        gqlFields: 'id',
      }),
    ]);

    expect(guestData.commandMenuItems.map(({ id }) => id)).not.toContain(
      frontComponentCommandMenuItemId,
    );
    expect(adminData.commandMenuItems.map(({ id }) => id)).toContain(
      frontComponentCommandMenuItemId,
    );
  });
});
