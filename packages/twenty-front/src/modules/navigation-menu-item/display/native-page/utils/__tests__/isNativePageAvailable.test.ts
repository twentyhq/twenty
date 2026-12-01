import { PermissionFlagType } from 'twenty-shared/constants';

import { isNativePageAvailable } from '@/navigation-menu-item/display/native-page/utils/isNativePageAvailable';

describe('isNativePageAvailable', () => {
  it('hides Billing when billing is disabled', () => {
    expect(
      isNativePageAvailable({
        item: { nativePageKey: 'settingsBilling' },
        permissionFlagMap: { [PermissionFlagType.BILLING]: true },
        isBillingEnabled: false,
      }),
    ).toBe(false);
  });

  it('shows Billing when billing is enabled and permitted', () => {
    expect(
      isNativePageAvailable({
        item: { nativePageKey: 'settingsBilling' },
        permissionFlagMap: { [PermissionFlagType.BILLING]: true },
        isBillingEnabled: true,
      }),
    ).toBe(true);
  });

  it('requires the page permission', () => {
    expect(
      isNativePageAvailable({
        item: { nativePageKey: 'settingsMembers' },
        permissionFlagMap: {},
        isBillingEnabled: true,
      }),
    ).toBe(false);
  });
});
