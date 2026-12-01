import { copyCommandMenuItemAvailabilityToNativePageKeyOverride } from 'src/database/commands/upgrade-version-command/2-66/utils/copy-command-menu-item-availability-to-native-page-key-override.util';
import { removeCommandMenuItemNativePageKeyOverride } from 'src/database/commands/upgrade-version-command/2-66/utils/remove-command-menu-item-native-page-key-override.util';

const CUSTOM_APPLICATION = 'f9bf8ba5-3329-4569-85a2-0d1f55ec8b3a';
const OTHER_APPLICATION = '2a0e1d4c-6f3b-4c2e-9a51-8d7e6f5c4b3a';

describe('copyCommandMenuItemAvailabilityToNativePageKeyOverride', () => {
  it('should add the native page next to the core object in a legacy flat entry', () => {
    expect(
      copyCommandMenuItemAvailabilityToNativePageKeyOverride({
        availabilityObjectMetadataId: null,
        availabilityCoreObjectName: 'workflow',
      }),
    ).toEqual({
      availabilityObjectMetadataId: null,
      availabilityCoreObjectName: 'workflow',
      availabilityNativePageKey: 'workflows',
    });
  });

  it('should copy each authored entry and keep an override that clears the scope', () => {
    expect(
      copyCommandMenuItemAvailabilityToNativePageKeyOverride({
        [CUSTOM_APPLICATION]: {
          isPinned: false,
          availabilityCoreObjectName: 'workflow',
        },
        [OTHER_APPLICATION]: { availabilityCoreObjectName: null },
      }),
    ).toEqual({
      [CUSTOM_APPLICATION]: {
        isPinned: false,
        availabilityCoreObjectName: 'workflow',
        availabilityNativePageKey: 'workflows',
      },
      [OTHER_APPLICATION]: {
        availabilityCoreObjectName: null,
        availabilityNativePageKey: null,
      },
    });
  });

  it('should leave overrides without a core object untouched', () => {
    const overrides = { [CUSTOM_APPLICATION]: { isPinned: true } };

    expect(
      copyCommandMenuItemAvailabilityToNativePageKeyOverride(overrides),
    ).toEqual(overrides);
    expect(copyCommandMenuItemAvailabilityToNativePageKeyOverride(null)).toBe(
      null,
    );
  });

  it('should be undone by removeCommandMenuItemNativePageKeyOverride', () => {
    const legacyOverrides = { availabilityCoreObjectName: 'workflow' };
    const authoredOverrides = {
      [CUSTOM_APPLICATION]: {
        isPinned: false,
        availabilityCoreObjectName: 'workflow',
      },
    };

    expect(
      removeCommandMenuItemNativePageKeyOverride(
        copyCommandMenuItemAvailabilityToNativePageKeyOverride(legacyOverrides),
      ),
    ).toEqual(legacyOverrides);
    expect(
      removeCommandMenuItemNativePageKeyOverride(
        copyCommandMenuItemAvailabilityToNativePageKeyOverride(
          authoredOverrides,
        ),
      ),
    ).toEqual(authoredOverrides);
  });
});
