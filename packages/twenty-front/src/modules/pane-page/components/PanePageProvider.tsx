import { type ReactNode, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type PanePagePointers } from '@/pane-page/types/PanePagePointers';
import {
  WorkspaceSurfaceContext,
  type WorkspaceSurfaceContextValue,
} from '@/ui/layout/contexts/WorkspaceSurfaceContext';

type PanePageProviderProps = {
  panePagePointer: keyof PanePagePointers;
  children: ReactNode;
};

export const PanePageProvider = ({
  panePagePointer,
  children,
}: PanePageProviderProps) => {
  const panePagePointers = useAtomStateValue(panePagePointersSelector);
  const panePageInstanceId = panePagePointers[panePagePointer];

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
