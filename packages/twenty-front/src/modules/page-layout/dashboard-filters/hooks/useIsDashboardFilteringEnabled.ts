import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey, PageLayoutType } from '~/generated-metadata/graphql';

export const useIsDashboardFilteringEnabled = () => {
  const isDashboardFiltersFeatureEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
  );
  const { layoutType } = useLayoutRenderingContext();

  return (
    isDashboardFiltersFeatureEnabled &&
    (layoutType === PageLayoutType.DASHBOARD ||
      layoutType === PageLayoutType.STANDALONE_PAGE)
  );
};
