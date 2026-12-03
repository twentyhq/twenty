import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { panePageInstanceIdFamilySelector } from '@/pane-page/states/selectors/panePageInstanceIdFamilySelector';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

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

  if (!isDefined(panePageInstanceId)) {
    return null;
  }

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={{ instanceId: panePageInstanceId }}
    >
      {children}
    </ContextStoreComponentInstanceContext.Provider>
  );
};
