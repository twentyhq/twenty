import { render } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type CommandMenuCoreObjectName } from 'twenty-shared/types';

import { RouteContextStoreCoreObjectNameEffect } from '@/context-store/components/RouteContextStoreCoreObjectNameEffect';
import { INITIAL_PANE_PAGE_INSTANCE_ID } from '@/pane-page/constants/InitialPanePageInstanceId';
import { contextStoreCurrentCoreObjectNameComponentState } from '@/context-store/states/contextStoreCurrentCoreObjectNameComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const getMainContextStoreCoreObjectName = () =>
  jotaiStore.get(
    contextStoreCurrentCoreObjectNameComponentState.atomFamily({
      instanceId: INITIAL_PANE_PAGE_INSTANCE_ID,
    }),
  );

const renderEffect = (coreObjectName: CommandMenuCoreObjectName | null) => (
  <JotaiProvider store={jotaiStore}>
    <ContextStoreComponentInstanceContext.Provider
      value={{ instanceId: INITIAL_PANE_PAGE_INSTANCE_ID }}
    >
      <RouteContextStoreCoreObjectNameEffect coreObjectName={coreObjectName} />
    </ContextStoreComponentInstanceContext.Provider>
  </JotaiProvider>
);

describe('RouteContextStoreCoreObjectNameEffect', () => {
  it('clears the core object when leaving a workflow page', () => {
    const { rerender } = render(renderEffect('workflow'));

    expect(getMainContextStoreCoreObjectName()).toBe('workflow');

    rerender(renderEffect(null));

    expect(getMainContextStoreCoreObjectName()).toBeNull();
  });
});
