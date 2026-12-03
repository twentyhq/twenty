import { type ReactNode, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { panePageInstanceIdFamilySelector } from '@/pane-page/states/selectors/panePageInstanceIdFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import {
  WorkspaceSurfaceContext,
  type WorkspaceSurfaceContextValue,
} from '@/ui/layout/contexts/WorkspaceSurfaceContext';

type PanePageProviderProps = {
  panePosition: PanePosition;
  children: ReactNode;
};

export const PanePageProvider = ({
  panePosition,
  children,
}: PanePageProviderProps) => {
  const panePageInstanceId = useAtomFamilySelectorValue(
    panePageInstanceIdFamilySelector,
    panePosition,
  );

  const contextStoreValue = useMemo(
    () => ({ instanceId: panePageInstanceId ?? '' }),
    [panePageInstanceId],
  );
  const workspaceSurface = useMemo<WorkspaceSurfaceContextValue>(
    () => ({
      type: 'main',
      instanceId: panePageInstanceId ?? '',
      ownsRouteLocation: true,
    }),
    [panePageInstanceId],
  );

  if (!isDefined(panePageInstanceId)) {
    return null;
  }

  return (
    <WorkspaceSurfaceContext.Provider value={workspaceSurface}>
      <ContextStoreComponentInstanceContext.Provider value={contextStoreValue}>
        {children}
      </ContextStoreComponentInstanceContext.Provider>
    </WorkspaceSurfaceContext.Provider>
  );
};
