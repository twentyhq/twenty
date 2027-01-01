import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/find-navigation-menu-items.util';
import { type Manifest } from 'twenty-shared/application';
import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const TEST_FOLDER_ID = uuidv4();
const TEST_CHILD_ID = uuidv4();

const NAV_ITEM_GQL_FIELDS = `
  id
  type
  name
  icon
  link
  position
  parentId
  applicationId
  conditionalAvailability
`;

let testApplicationId: string;

const buildManifest = (
  overrides?: Partial<Pick<Manifest, 'navigationMenuItems'>>,
) =>
  buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
    overrides,
  });

const findAppNavigationMenuItems = async () => {
  const { data } = await findNavigationMenuItems({
    gqlFields: NAV_ITEM_GQL_FIELDS,
    expectToFail: false,
    input: undefined,
  });

  return data.navigationMenuItems.filter(
    (item) => item.applicationId === testApplicationId,
  );
};

describe('Manifest update - navigation menu items', () => {
  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing navigation menu item manifest updates',
      sourcePath: 'test-manifest-update-nav',
    });

    const result = await globalThis.testDataSource.query(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1`,
      [TEST_APP_ID],
    );

    testApplicationId = result[0].id;
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('should create a folder and a child item when child is listed BEFORE folder in manifest', async () => {
    await syncApplication({
      manifest: buildManifest({
        navigationMenuItems: [
          {
            universalIdentifier: TEST_CHILD_ID,
            type: NavigationMenuItemType.LINK,
            name: 'Child Link',
            icon: 'IconLink',
            position: 1,
            link: 'https://example.com',
            parentUniversalIdentifier: TEST_FOLDER_ID,
          },
          {
            universalIdentifier: TEST_FOLDER_ID,
            type: NavigationMenuItemType.FOLDER,
            name: 'Test Folder',
            icon: 'IconFolder',
            position: 0,
          },
        ],
      }),
      expectToFail: false,
    });

    const items = await findAppNavigationMenuItems();

    expect(items).toHaveLength(2);

    const folder = items.find(
      (item) => item.type === NavigationMenuItemType.FOLDER,
    );
    const child = items.find(
      (item) => item.type === NavigationMenuItemType.LINK,
    );

    expect(folder).toBeDefined();
    expect(folder).toMatchObject({
      type: NavigationMenuItemType.FOLDER,
      name: 'Test Folder',
    });

    expect(child).toBeDefined();
    expect(child).toMatchObject({
      type: NavigationMenuItemType.LINK,
      name: 'Child Link',
      parentId: folder!.id,
    });
  }, 60000);

  it('should update navigation menu item properties on second sync', async () => {
    await syncApplication({
      manifest: buildManifest({
        navigationMenuItems: [
          {
            universalIdentifier: TEST_FOLDER_ID,
            type: NavigationMenuItemType.FOLDER,
            name: 'Test Folder',
            icon: 'IconFolder',
            position: 0,
          },
        ],
      }),
      expectToFail: false,
    });

    const itemsAfterFirstSync = await findAppNavigationMenuItems();

    expect(itemsAfterFirstSync).toHaveLength(1);
    expect(itemsAfterFirstSync[0]).toMatchObject({
      name: 'Test Folder',
      icon: 'IconFolder',
    });

    await syncApplication({
      manifest: buildManifest({
        navigationMenuItems: [
          {
            universalIdentifier: TEST_FOLDER_ID,
            type: NavigationMenuItemType.FOLDER,
            name: 'Renamed Folder',
            icon: 'IconFolderOpen',
            position: 0,
          },
        ],
      }),
      expectToFail: false,
    });

    const itemsAfterSecondSync = await findAppNavigationMenuItems();

    expect(itemsAfterSecondSync).toHaveLength(1);
    expect(itemsAfterSecondSync[0]).toMatchObject({
      name: 'Renamed Folder',
      icon: 'IconFolderOpen',
    });
  }, 60000);

  it('should store the tree of a rule written as text and clear it when the manifest drops it', async () => {
    const link = {
      universalIdentifier: TEST_CHILD_ID,
      type: NavigationMenuItemType.LINK,
      name: 'Docs',
      position: 0,
      link: 'https://example.com',
    };
    const manifest = buildManifest({
      navigationMenuItems: [
        { ...link, conditionalAvailability: 'device == "DESKTOP"' },
      ],
    });

    await syncApplication({ manifest, expectToFail: false });

    const [item] = await findAppNavigationMenuItems();

    expect(item.conditionalAvailability).toEqual(
      buildDeviceConditionalEvaluationNode('DESKTOP'),
    );

    const secondSync = await syncApplication({ manifest, expectToFail: false });

    expect(secondSync.data.syncApplication.actions).toEqual([]);

    await syncApplication({
      manifest: buildManifest({ navigationMenuItems: [link] }),
      expectToFail: false,
    });

    const [itemWithoutRule] = await findAppNavigationMenuItems();

    expect(itemWithoutRule.conditionalAvailability).toBeNull();
  }, 60000);

  it('should move existing menu items into a folder created in the same sync', async () => {
    await syncApplication({
      manifest: buildManifest({
        navigationMenuItems: [
          {
            universalIdentifier: TEST_CHILD_ID,
            type: NavigationMenuItemType.LINK,
            name: 'Child Link',
            icon: 'IconLink',
            position: 0,
            link: 'https://example.com',
          },
        ],
      }),
      expectToFail: false,
    });

    const itemsAfterFirstSync = await findAppNavigationMenuItems();

    expect(itemsAfterFirstSync).toHaveLength(1);
    expect(itemsAfterFirstSync[0]).toMatchObject({
      type: NavigationMenuItemType.LINK,
      name: 'Child Link',
      parentId: null,
    });

    await syncApplication({
      manifest: buildManifest({
        navigationMenuItems: [
          {
            universalIdentifier: TEST_FOLDER_ID,
            type: NavigationMenuItemType.FOLDER,
            name: 'Test Folder',
            icon: 'IconFolder',
            position: 0,
          },
          {
            universalIdentifier: TEST_CHILD_ID,
            type: NavigationMenuItemType.LINK,
            name: 'Child Link',
            icon: 'IconLink',
            position: 0,
            link: 'https://example.com',
            parentUniversalIdentifier: TEST_FOLDER_ID,
          },
        ],
      }),
      expectToFail: false,
    });

    const itemsAfterSecondSync = await findAppNavigationMenuItems();

    expect(itemsAfterSecondSync).toHaveLength(2);

    const folder = itemsAfterSecondSync.find(
      (item) => item.type === NavigationMenuItemType.FOLDER,
    );
    const child = itemsAfterSecondSync.find(
      (item) => item.type === NavigationMenuItemType.LINK,
    );

    expect(folder).toBeDefined();
    expect(child).toBeDefined();
    expect(child).toMatchObject({
      type: NavigationMenuItemType.LINK,
      name: 'Child Link',
      parentId: folder!.id,
    });
  }, 60000);

  it('should delete navigation menu items when removed from manifest on second sync', async () => {
    await syncApplication({
      manifest: buildManifest({
        navigationMenuItems: [
          {
            universalIdentifier: TEST_FOLDER_ID,
            type: NavigationMenuItemType.FOLDER,
            name: 'Test Folder',
            icon: 'IconFolder',
            position: 0,
          },
          {
            universalIdentifier: TEST_CHILD_ID,
            type: NavigationMenuItemType.LINK,
            name: 'Child Link',
            icon: 'IconLink',
            position: 1,
            link: 'https://example.com',
            parentUniversalIdentifier: TEST_FOLDER_ID,
          },
        ],
      }),
      expectToFail: false,
    });

    const itemsAfterFirstSync = await findAppNavigationMenuItems();

    expect(itemsAfterFirstSync).toHaveLength(2);

    await syncApplication({
      manifest: buildManifest({
        navigationMenuItems: [
          {
            universalIdentifier: TEST_FOLDER_ID,
            type: NavigationMenuItemType.FOLDER,
            name: 'Test Folder',
            icon: 'IconFolder',
            position: 0,
          },
        ],
      }),
      expectToFail: false,
    });

    const itemsAfterSecondSync = await findAppNavigationMenuItems();

    expect(itemsAfterSecondSync).toHaveLength(1);
    expect(itemsAfterSecondSync[0]).toMatchObject({
      type: NavigationMenuItemType.FOLDER,
      name: 'Test Folder',
    });
  }, 60000);
});
