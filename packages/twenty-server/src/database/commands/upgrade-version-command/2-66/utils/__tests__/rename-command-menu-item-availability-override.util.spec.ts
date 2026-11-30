import { renameCommandMenuItemAvailabilityOverride } from 'src/database/commands/upgrade-version-command/2-66/utils/rename-command-menu-item-availability-override.util';

const TO_NATIVE_PAGE_KEY = {
  fromKey: 'availabilityCoreObjectName',
  toKey: 'availabilityNativePageKey',
  fromValue: 'workflow',
  toValue: 'workflows',
};

const TO_CORE_OBJECT_NAME = {
  fromKey: 'availabilityNativePageKey',
  toKey: 'availabilityCoreObjectName',
  fromValue: 'workflows',
  toValue: 'workflow',
};

const AUTHOR = '20202020-64aa-4b6f-b003-9c74b97cee20';
const OTHER_AUTHOR = '5d5e5c1c-4a51-4c0b-9a4b-0d8f2f6f7a11';

describe('renameCommandMenuItemAvailabilityOverride', () => {
  it('should rename the key and its workflow value in each authored entry', () => {
    expect(
      renameCommandMenuItemAvailabilityOverride({
        overrides: {
          [AUTHOR]: {
            isPinned: true,
            availabilityObjectMetadataId: null,
            availabilityCoreObjectName: 'workflow',
          },
          [OTHER_AUTHOR]: { label: 'Run' },
        },
        rename: TO_NATIVE_PAGE_KEY,
      }),
    ).toEqual({
      [AUTHOR]: {
        isPinned: true,
        availabilityObjectMetadataId: null,
        availabilityNativePageKey: 'workflows',
      },
      [OTHER_AUTHOR]: { label: 'Run' },
    });
  });

  it('should keep a null override that clears the base target', () => {
    expect(
      renameCommandMenuItemAvailabilityOverride({
        overrides: {
          [AUTHOR]: {
            availabilityObjectMetadataId: 'object-id',
            availabilityCoreObjectName: null,
          },
        },
        rename: TO_NATIVE_PAGE_KEY,
      }),
    ).toEqual({
      [AUTHOR]: {
        availabilityObjectMetadataId: 'object-id',
        availabilityNativePageKey: null,
      },
    });
  });

  it('should rename a legacy flat entry', () => {
    expect(
      renameCommandMenuItemAvailabilityOverride({
        overrides: { position: 3, availabilityCoreObjectName: 'workflow' },
        rename: TO_NATIVE_PAGE_KEY,
      }),
    ).toEqual({ position: 3, availabilityNativePageKey: 'workflows' });
  });

  it('should leave overrides without the key and non-object overrides unchanged', () => {
    const overrides = { [AUTHOR]: { label: 'availabilityCoreObjectName' } };

    expect(
      renameCommandMenuItemAvailabilityOverride({
        overrides,
        rename: TO_NATIVE_PAGE_KEY,
      }),
    ).toEqual(overrides);
    expect(
      renameCommandMenuItemAvailabilityOverride({
        overrides: null,
        rename: TO_NATIVE_PAGE_KEY,
      }),
    ).toBeNull();
  });

  it('should be reversible', () => {
    const overrides = {
      [AUTHOR]: { availabilityCoreObjectName: 'workflow' },
      [OTHER_AUTHOR]: { availabilityCoreObjectName: null, isPinned: false },
    };

    expect(
      renameCommandMenuItemAvailabilityOverride({
        overrides: renameCommandMenuItemAvailabilityOverride({
          overrides,
          rename: TO_NATIVE_PAGE_KEY,
        }),
        rename: TO_CORE_OBJECT_NAME,
      }),
    ).toEqual(overrides);
  });
});
