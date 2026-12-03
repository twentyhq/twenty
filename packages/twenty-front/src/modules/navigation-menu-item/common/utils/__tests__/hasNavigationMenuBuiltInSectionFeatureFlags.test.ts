import { hasNavigationMenuBuiltInSectionFeatureFlags } from '@/navigation-menu-item/common/utils/hasNavigationMenuBuiltInSectionFeatureFlags';

describe('hasNavigationMenuBuiltInSectionFeatureFlags', () => {
  it('should need the inbox for inbox sections only', () => {
    expect(
      hasNavigationMenuBuiltInSectionFeatureFlags({
        builtInSectionKey: 'aiChatChannels',
        featureFlagsMap: {},
      }),
    ).toBe(false);
    expect(
      hasNavigationMenuBuiltInSectionFeatureFlags({
        builtInSectionKey: 'aiChatRecents',
        featureFlagsMap: {},
      }),
    ).toBe(true);
  });

  it('should not report flags as met for an unknown section', () => {
    expect(
      hasNavigationMenuBuiltInSectionFeatureFlags({
        builtInSectionKey: 'unknown',
        featureFlagsMap: {},
      }),
    ).toBe(false);
  });
});
