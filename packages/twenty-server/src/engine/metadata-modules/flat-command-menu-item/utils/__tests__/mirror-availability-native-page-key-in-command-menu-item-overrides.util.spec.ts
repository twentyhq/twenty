import { mirrorAvailabilityNativePageKeyInCommandMenuItemOverrides } from 'src/engine/metadata-modules/flat-command-menu-item/utils/mirror-availability-native-page-key-in-command-menu-item-overrides.util';

const AUTHOR = 'f9bf8ba5-3329-4569-85a2-0d1f55ec8b3a';
const OTHER_AUTHOR = '2a0e1d4c-6f3b-4c2e-9a51-8d7e6f5c4b3a';

describe('mirrorAvailabilityNativePageKeyInCommandMenuItemOverrides', () => {
  it('should mirror the workflow core object as the workflows native page', () => {
    expect(
      mirrorAvailabilityNativePageKeyInCommandMenuItemOverrides({
        [AUTHOR]: { isPinned: false, availabilityCoreObjectName: 'workflow' },
      }),
    ).toEqual({
      [AUTHOR]: {
        isPinned: false,
        availabilityCoreObjectName: 'workflow',
        availabilityNativePageKey: 'workflows',
      },
    });
  });

  it('should mirror a cleared core object as a cleared native page', () => {
    expect(
      mirrorAvailabilityNativePageKeyInCommandMenuItemOverrides({
        [AUTHOR]: {
          availabilityCoreObjectName: null,
          availabilityNativePageKey: 'workflows',
        },
      }),
    ).toEqual({
      [AUTHOR]: {
        availabilityCoreObjectName: null,
        availabilityNativePageKey: null,
      },
    });
  });

  it('should drop a native page left behind when the core object override is reverted', () => {
    expect(
      mirrorAvailabilityNativePageKeyInCommandMenuItemOverrides({
        [AUTHOR]: { isPinned: true, availabilityNativePageKey: 'workflows' },
        [OTHER_AUTHOR]: { label: 'Run' },
      }),
    ).toEqual({
      [AUTHOR]: { isPinned: true },
      [OTHER_AUTHOR]: { label: 'Run' },
    });
  });

  it('should keep null overrides', () => {
    expect(
      mirrorAvailabilityNativePageKeyInCommandMenuItemOverrides(null),
    ).toBeNull();
  });
});
