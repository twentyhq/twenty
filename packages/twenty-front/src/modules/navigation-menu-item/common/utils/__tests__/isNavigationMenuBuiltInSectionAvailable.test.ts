import { isNavigationMenuBuiltInSectionAvailable } from '@/navigation-menu-item/common/utils/isNavigationMenuBuiltInSectionAvailable';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const INBOX_ON = { [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: true };

describe('isNavigationMenuBuiltInSectionAvailable', () => {
  it('should offer an inbox section with the inbox and the AI permission', () => {
    expect(
      isNavigationMenuBuiltInSectionAvailable({
        builtInSectionKey: 'aiChatChannels',
        featureFlagsMap: INBOX_ON,
        permissionFlagMap: { AI: true },
      }),
    ).toBe(true);
  });

  it('should not offer an inbox section while the inbox is off', () => {
    expect(
      isNavigationMenuBuiltInSectionAvailable({
        builtInSectionKey: 'aiChatChannels',
        featureFlagsMap: {},
        permissionFlagMap: { AI: true },
      }),
    ).toBe(false);
  });

  it('should not offer a chat section without the AI permission', () => {
    expect(
      isNavigationMenuBuiltInSectionAvailable({
        builtInSectionKey: 'aiChatChannels',
        featureFlagsMap: INBOX_ON,
        permissionFlagMap: { AI: false },
      }),
    ).toBe(false);
  });

  it('should not offer an unknown section', () => {
    expect(
      isNavigationMenuBuiltInSectionAvailable({
        builtInSectionKey: 'unknown',
        featureFlagsMap: INBOX_ON,
        permissionFlagMap: { AI: true },
      }),
    ).toBe(false);
  });
});
