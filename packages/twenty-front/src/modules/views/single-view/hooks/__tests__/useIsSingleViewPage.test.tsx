import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import {
  RecordIndexContextProvider,
  type RecordIndexContextValue,
} from '@/object-record/record-index/contexts/RecordIndexContext';
import { useIsSingleViewPage } from '@/views/single-view/hooks/useIsSingleViewPage';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const INSTANCE_ID = 'single-view-test';
const VIEW_ID = 'view-id';

const isSingleViewPage = ({
  path,
  isFlagEnabled = true,
}: {
  path: string;
  isFlagEnabled?: boolean;
}) => {
  const store = createStore();
  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      {
        key: FeatureFlagKey.IS_ALL_VIEWS_ENABLED,
        value: isFlagEnabled,
      },
    ],
  });
  store.set(
    contextStoreCurrentViewIdComponentState.atomFamily({
      instanceId: INSTANCE_ID,
    }),
    VIEW_ID,
  );

  const wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <ContextStoreComponentInstanceContext.Provider
          value={{ instanceId: INSTANCE_ID }}
        >
          <RecordIndexContextProvider
            value={{ objectNameSingular: 'company' } as RecordIndexContextValue}
          >
            {children}
          </RecordIndexContextProvider>
        </ContextStoreComponentInstanceContext.Provider>
      </MemoryRouter>
    </JotaiProvider>
  );

  return renderHook(() => useIsSingleViewPage(), { wrapper }).result.current;
};

describe('useIsSingleViewPage', () => {
  it('should be true for a view opened from the sidebar', () => {
    expect(
      isSingleViewPage({
        path: `/objects/companies?viewId=${VIEW_ID}&singleView=true`,
      }),
    ).toBe(true);
  });

  it('should be false for the same view on the object page', () => {
    expect(
      isSingleViewPage({ path: `/objects/companies?viewId=${VIEW_ID}` }),
    ).toBe(false);
  });

  it('should be false when the URL points to a view that is not displayed', () => {
    expect(
      isSingleViewPage({
        path: '/objects/companies?viewId=deleted-view-id&singleView=true',
      }),
    ).toBe(false);
  });

  it('should be false when the flag is off', () => {
    expect(
      isSingleViewPage({
        path: `/objects/companies?viewId=${VIEW_ID}&singleView=true`,
        isFlagEnabled: false,
      }),
    ).toBe(false);
  });
});
