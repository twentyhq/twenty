import { dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides } from 'src/engine/metadata-modules/flat-command-menu-item/utils/drop-orphaned-availability-core-object-name-in-command-menu-item-overrides.util';

const AUTHOR = 'f9bf8ba5-3329-4569-85a2-0d1f55ec8b3a';
const OTHER_AUTHOR = '2a0e1d4c-6f3b-4c2e-9a51-8d7e6f5c4b3a';

describe('dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides', () => {
  it('should drop the legacy key left behind when the native page override is reverted', () => {
    expect(
      dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides({
        [AUTHOR]: {
          isPinned: true,
          availabilityCoreObjectName: 'workflow',
        },
      }),
    ).toEqual({ [AUTHOR]: { isPinned: true } });
  });

  it('should keep entries that carry the native page key or no scope key', () => {
    const overrides: Parameters<
      typeof dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides
    >[0] = {
      [AUTHOR]: {
        availabilityNativePageKey: 'agents',
        availabilityCoreObjectName: null,
      },
      [OTHER_AUTHOR]: { label: 'Run' },
    };

    expect(
      dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides(
        overrides,
      ),
    ).toEqual(overrides);
  });

  it('should drop an entry the legacy key leaves empty', () => {
    expect(
      dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides({
        [AUTHOR]: { availabilityCoreObjectName: null },
        [OTHER_AUTHOR]: { label: 'Run' },
      }),
    ).toEqual({ [OTHER_AUTHOR]: { label: 'Run' } });
  });

  it('should return null when no entry is left', () => {
    expect(
      dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides({
        [AUTHOR]: { availabilityCoreObjectName: 'workflow' },
      }),
    ).toBeNull();
  });

  it('should keep null overrides', () => {
    expect(
      dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides(null),
    ).toBeNull();
  });
});
