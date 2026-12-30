import { hasNativePageFeatureFlag } from '@/navigation-menu-item/display/native-page/utils/hasNativePageFeatureFlag';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

describe('hasNativePageFeatureFlag', () => {
  it.each<{
    nativePageKey: string | undefined;
    featureFlagsMap: Record<string, boolean>;
    expected: boolean;
  }>([
    { nativePageKey: 'agents', featureFlagsMap: {}, expected: true },
    { nativePageKey: undefined, featureFlagsMap: {}, expected: true },
    { nativePageKey: 'functions', featureFlagsMap: {}, expected: false },
    {
      nativePageKey: 'functions',
      featureFlagsMap: { [FeatureFlagKey.IS_FUNCTIONS_PAGE_ENABLED]: true },
      expected: true,
    },
  ])(
    'returns $expected for $nativePageKey with flags $featureFlagsMap',
    ({ nativePageKey, featureFlagsMap, expected }) => {
      expect(
        hasNativePageFeatureFlag({ item: { nativePageKey }, featureFlagsMap }),
      ).toBe(expected);
    },
  );
});
