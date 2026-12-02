import { useContext } from 'react';

import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';

export const usePageLayoutSurfaceInstanceId = () => {
  const layout = useContext(PageLayoutComponentInstanceContext);
  return layout?.surfaceInstanceId ?? layout?.instanceId;
};
