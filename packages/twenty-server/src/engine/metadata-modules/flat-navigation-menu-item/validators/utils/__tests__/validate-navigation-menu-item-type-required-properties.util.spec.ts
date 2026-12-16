import { NavigationMenuItemType } from 'twenty-shared/types';

import { validateNavigationMenuItemTypeRequiredProperties } from 'src/engine/metadata-modules/flat-navigation-menu-item/validators/utils/validate-navigation-menu-item-type-required-properties.util';
import { NavigationMenuItemExceptionCode } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';
import { type UniversalFlatNavigationMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-navigation-menu-item.type';

const VALID_UUID = '20202020-b001-4b01-8b01-c0aba11c0001';
const OTHER_VALID_UUID = '20202020-b002-4b02-8b02-c0aba11c0002';

const buildFlatNavigationMenuItem = (
  overrides: Omit<
    Partial<UniversalFlatNavigationMenuItem>,
    'nativePageKey' | 'builtInSectionKey'
  > & {
    nativePageKey?: string | null;
    builtInSectionKey?: string | null;
  },
): UniversalFlatNavigationMenuItem =>
  ({
    universalIdentifier: VALID_UUID,
    name: null,
    link: null,
    nativePageKey: null,
    builtInSectionKey: null,
    icon: null,
    color: null,
    position: 0,
    targetRecordId: null,
    userWorkspaceId: null,
    parentUniversalIdentifier: null,
    viewUniversalIdentifier: null,
    pageLayoutUniversalIdentifier: null,
    targetObjectMetadataUniversalIdentifier: null,
    ...overrides,
  }) as UniversalFlatNavigationMenuItem;

describe('validateNavigationMenuItemTypeRequiredProperties', () => {
  it('rejects the API-only channel type in stored metadata', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.INBOX_CHANNEL,
        agentChatChannelUniversalIdentifier: VALID_UUID,
      }),
    });

    expect(errors).toHaveLength(1);
  });

  it('should return an error when type is not defined', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: undefined,
      }),
    });

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      code: NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      message: 'Navigation menu item type is required',
    });
  });

  it.each([
    {
      type: NavigationMenuItemType.FOLDER,
      expectedMessages: ['A name is required for FOLDER type'],
    },
    {
      type: NavigationMenuItemType.TAB,
      expectedMessages: ['A name is required for TAB type'],
    },
    {
      type: NavigationMenuItemType.SECTION,
      expectedMessages: ['A name is required for SECTION type'],
    },
    {
      type: NavigationMenuItemType.OBJECT,
      expectedMessages: [
        'A valid targetObjectMetadataUniversalIdentifier is required for OBJECT type',
      ],
    },
    {
      type: NavigationMenuItemType.VIEW,
      expectedMessages: [
        'A valid viewUniversalIdentifier is required for VIEW type',
      ],
    },
    {
      type: NavigationMenuItemType.RECORD,
      expectedMessages: [
        'A valid targetRecordId is required for RECORD type',
        'A valid targetObjectMetadataUniversalIdentifier is required for RECORD type',
      ],
    },
    {
      type: NavigationMenuItemType.LINK,
      expectedMessages: ['A valid link is required for LINK type'],
    },
    {
      type: NavigationMenuItemType.PAGE_LAYOUT,
      expectedMessages: [
        'A valid pageLayoutUniversalIdentifier is required for PAGE_LAYOUT type',
      ],
    },
    {
      type: NavigationMenuItemType.NATIVE_PAGE,
      expectedMessages: [
        'A valid nativePageKey is required for NATIVE_PAGE type',
      ],
    },
    {
      type: NavigationMenuItemType.WORKFLOW,
      expectedMessages: [
        'A valid workflowUniversalIdentifier is required for WORKFLOW type',
      ],
    },
    {
      type: NavigationMenuItemType.AGENT,
      expectedMessages: [
        'A valid agentUniversalIdentifier is required for AGENT type',
      ],
    },
  ])(
    'should report every missing property for $type type',
    ({ type, expectedMessages }) => {
      const errors = validateNavigationMenuItemTypeRequiredProperties({
        flatNavigationMenuItem: buildFlatNavigationMenuItem({ type }),
      });

      expect(errors.map(({ message }) => message)).toEqual(expectedMessages);
    },
  );

  it.each([
    {
      type: NavigationMenuItemType.FOLDER,
      overrides: { name: 'My folder' },
    },
    {
      type: NavigationMenuItemType.TAB,
      overrides: { name: 'My tab' },
    },
    {
      type: NavigationMenuItemType.SECTION,
      overrides: { name: 'My section' },
    },
    {
      type: NavigationMenuItemType.OBJECT,
      overrides: { targetObjectMetadataUniversalIdentifier: VALID_UUID },
    },
    {
      type: NavigationMenuItemType.VIEW,
      overrides: { viewUniversalIdentifier: VALID_UUID },
    },
    {
      type: NavigationMenuItemType.RECORD,
      overrides: {
        targetRecordId: VALID_UUID,
        targetObjectMetadataUniversalIdentifier: OTHER_VALID_UUID,
      },
    },
    {
      type: NavigationMenuItemType.LINK,
      overrides: { link: 'https://twenty.com' },
    },
    {
      type: NavigationMenuItemType.LINK,
      overrides: { link: '/workflows' },
    },
    {
      type: NavigationMenuItemType.PAGE_LAYOUT,
      overrides: { pageLayoutUniversalIdentifier: VALID_UUID },
    },
    {
      type: NavigationMenuItemType.NATIVE_PAGE,
      overrides: { nativePageKey: 'workflows' as const },
    },
    {
      type: NavigationMenuItemType.WORKFLOW,
      overrides: { workflowUniversalIdentifier: VALID_UUID },
    },
    {
      type: NavigationMenuItemType.AGENT,
      overrides: { agentUniversalIdentifier: VALID_UUID },
    },
  ])(
    'should not report any error when $type type properties are valid',
    ({ type, overrides }) => {
      const errors = validateNavigationMenuItemTypeRequiredProperties({
        flatNavigationMenuItem: buildFlatNavigationMenuItem({
          type,
          ...overrides,
        }),
      });

      expect(errors).toEqual([]);
    },
  );

  it('should report an error when the native page key is unknown', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.NATIVE_PAGE,
        nativePageKey: 'settings',
      }),
    });

    expect(errors.map(({ message }) => message)).toEqual([
      'A valid nativePageKey is required for NATIVE_PAGE type',
    ]);
  });

  it('should accept a built-in section without a name', () => {
    expect(
      validateNavigationMenuItemTypeRequiredProperties({
        flatNavigationMenuItem: buildFlatNavigationMenuItem({
          type: NavigationMenuItemType.SECTION,
          builtInSectionKey: 'favorites',
        }),
      }),
    ).toEqual([]);
  });

  it('should report an error when the built-in section key is unknown', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.SECTION,
        builtInSectionKey: 'unknown',
      }),
    });

    expect(errors.map(({ message }) => message)).toEqual([
      'A valid builtInSectionKey is required for a built-in SECTION',
    ]);
  });

  it('should report an error when a built-in section key is set on another type', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.FOLDER,
        name: 'Folder',
        builtInSectionKey: 'favorites',
      }),
    });

    expect(errors.map(({ message }) => message)).toEqual([
      'A builtInSectionKey is only allowed on SECTION type',
    ]);
  });

  it('should accept a visible item limit on a section', () => {
    expect(
      validateNavigationMenuItemTypeRequiredProperties({
        flatNavigationMenuItem: buildFlatNavigationMenuItem({
          type: NavigationMenuItemType.SECTION,
          name: 'Section',
          visibleItemLimit: 5,
        }),
      }),
    ).toEqual([]);
  });

  it('should report an error when a visible item limit is set on another type', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.FOLDER,
        name: 'Folder',
        visibleItemLimit: 5,
      }),
    });

    expect(errors.map(({ message }) => message)).toEqual([
      'A visibleItemLimit is only allowed on SECTION type',
    ]);
  });

  it.each([0, 101, 2.5])(
    'should report an error when the visible item limit is %s',
    (visibleItemLimit) => {
      const errors = validateNavigationMenuItemTypeRequiredProperties({
        flatNavigationMenuItem: buildFlatNavigationMenuItem({
          type: NavigationMenuItemType.SECTION,
          name: 'Section',
          visibleItemLimit,
        }),
      });

      expect(errors.map(({ message }) => message)).toEqual([
        'A visibleItemLimit must be an integer between 1 and 100',
      ]);
    },
  );

  it('should return an error when type is unknown', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: 'UNKNOWN_NAVIGATION_MENU_ITEM_TYPE' as NavigationMenuItemType,
      }),
    });

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      code: NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      message:
        'Unknown navigation menu item type UNKNOWN_NAVIGATION_MENU_ITEM_TYPE',
    });
  });

  it('should treat blank folder names as missing', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.FOLDER,
        name: '   ',
      }),
    });

    expect(errors.map(({ message }) => message)).toEqual([
      'A name is required for FOLDER type',
    ]);
  });

  it('should report an error when the link is not a valid url', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.LINK,
        link: 'not a link',
      }),
    });

    expect(errors.map(({ message }) => message)).toEqual([
      'A valid link is required for LINK type',
    ]);
  });

  it('should report an error when a universal identifier is not a valid uuid', () => {
    const errors = validateNavigationMenuItemTypeRequiredProperties({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        type: NavigationMenuItemType.VIEW,
        viewUniversalIdentifier: 'not-a-uuid',
      }),
    });

    expect(errors.map(({ message }) => message)).toEqual([
      'A valid viewUniversalIdentifier is required for VIEW type',
    ]);
  });
});
