import { hasNativePagePermission } from '@/navigation-menu-item/display/native-page/utils/hasNativePagePermission';
import { PermissionFlagType } from '~/generated-metadata/graphql';

describe('hasNativePagePermission', () => {
  it('allows a native page when the member has its permission', () => {
    expect(
      hasNativePagePermission({
        item: { nativePageKey: 'agents' },
        permissionFlagMap: { [PermissionFlagType.AGENT_READ]: true },
      }),
    ).toBe(true);
  });

  it('refuses a native page when the member lacks its permission', () => {
    expect(
      hasNativePagePermission({
        item: { nativePageKey: 'agents' },
        permissionFlagMap: { [PermissionFlagType.WORKFLOW_READ]: true },
      }),
    ).toBe(false);
  });
});
