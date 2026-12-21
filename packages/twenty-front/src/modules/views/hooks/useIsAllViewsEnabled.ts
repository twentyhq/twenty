import {
  FeatureFlagKey,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

export const useIsAllViewsEnabled = (
  objectNameSingular: string | undefined,
) => {
  const isAllViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_ALL_VIEWS_ENABLED,
  );

  return (
    isAllViewsEnabled &&
    objectNameSingular !== StandardObjectNameSingular.InboxThread
  );
};
