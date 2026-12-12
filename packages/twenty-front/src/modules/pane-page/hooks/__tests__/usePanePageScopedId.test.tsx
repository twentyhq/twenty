import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';

const FIELDS_WIDGET_ID = 'fields-widget-1-record-1';

const renderPanePageScopedIdIn = (contextStoreInstanceId: string) => {
  const store = createStore();

  store.set(
    contextStoreEntryIdByInstanceIdFamilyState.atomFamily('first'),
    'first-pane-page',
  );
  store.set(
    contextStoreEntryIdByInstanceIdFamilyState.atomFamily('second'),
    'second-pane-page',
  );

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>
      <ContextStoreComponentInstanceContext.Provider
        value={{ instanceId: contextStoreInstanceId }}
      >
        {children}
      </ContextStoreComponentInstanceContext.Provider>
    </JotaiProvider>
  );

  return renderHook(() => usePanePageScopedId(FIELDS_WIDGET_ID), {
    wrapper: Wrapper,
  }).result.current;
};

describe('usePanePageScopedId', () => {
  it('gives the same record page id a distinct value in each pane', () => {
    expect(renderPanePageScopedIdIn('first')).toBe(
      `${FIELDS_WIDGET_ID}-first-pane-page`,
    );
    expect(renderPanePageScopedIdIn('second')).toBe(
      `${FIELDS_WIDGET_ID}-second-pane-page`,
    );
  });

  it('keeps the id as-is outside a pane page', () => {
    expect(renderPanePageScopedIdIn('side-panel-page')).toBe(FIELDS_WIDGET_ID);
  });
});
