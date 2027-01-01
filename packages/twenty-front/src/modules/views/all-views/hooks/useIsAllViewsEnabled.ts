import { FeatureFlagKey } from 'twenty-shared/types';

import { isAllViewsEnabledForObject } from '@/views/all-views/utils/isAllViewsEnabledForObject';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

export const useIsAllViewsEnabled = (
  objectNameSingular: string | undefined,
) => {
  const isAllViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_ALL_VIEWS_ENABLED,
  );

  return isAllViewsEnabledForObject({ isAllViewsEnabled, objectNameSingular });
};
