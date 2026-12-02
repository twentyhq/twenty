import { useStore } from 'jotai';
import { useCallback } from 'react';

import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { setDashboardEditMode } from '@/page-layout/utils/setDashboardEditMode';

export const useSetIsPageLayoutInEditMode = (pageLayoutIdFromProps: string) => {
  const pageLayoutId = useAvailableComponentInstanceIdOrThrow(
    PageLayoutComponentInstanceContext,
    pageLayoutIdFromProps,
  );
  const store = useStore();

  const setIsPageLayoutInEditMode = useCallback(
    (isEditing: boolean) =>
      setDashboardEditMode({ store, pageLayoutId, isEditing }),
    [pageLayoutId, store],
  );

  return { setIsPageLayoutInEditMode };
};
