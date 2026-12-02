import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';

export const usePageLayoutSurfaceInstanceId = (pageLayoutId?: string) => {
  const layout = useContext(PageLayoutComponentInstanceContext);
  if (isDefined(pageLayoutId) && pageLayoutId !== layout?.instanceId) {
    return pageLayoutId;
  }
  return layout?.surfaceInstanceId ?? layout?.instanceId;
};
