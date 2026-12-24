import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useNavigateToParentRecordIndex } from '@/object-record/record-show/hooks/useNavigateToParentRecordIndex';

const mockNavigateApp = jest.fn();

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => mockNavigateApp,
}));

jest.mock('@/ui/utilities/state/jotai/hooks/useSetAtomComponentState', () => ({
  useSetAtomComponentState: () => jest.fn(),
}));

const INSTANCE_ID = 'record-page';

const getSearchParamsOfParentIndex = ({
  url,
  isParentViewOpenedAlone,
}: {
  url: string;
  isParentViewOpenedAlone: boolean;
}) => {
  const store = createStore();
  store.set(
    contextStoreRecordShowParentViewComponentState.atomFamily({
      instanceId: INSTANCE_ID,
    }),
    {
      parentViewId: 'parent-view',
      isParentViewOpenedAlone,
      parentViewComponentId: 'record-index',
      parentViewObjectNameSingular: 'company',
      parentViewFilterGroups: [],
      parentViewFilters: [],
      parentViewSorts: [],
    },
  );

  const { result } = renderHook(
    () =>
      useNavigateToParentRecordIndex({
        objectNamePlural: 'companies',
        objectRecordId: 'record',
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[url]}>
          <JotaiProvider store={store}>
            <ContextStoreComponentInstanceContext.Provider
              value={{ instanceId: INSTANCE_ID }}
            >
              {children}
            </ContextStoreComponentInstanceContext.Provider>
          </JotaiProvider>
        </MemoryRouter>
      ),
    },
  );

  result.current();

  return mockNavigateApp.mock.calls[0][2];
};

describe('useNavigateToParentRecordIndex', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    { isParentViewOpenedAlone: true, singleView: 'true' },
    { isParentViewOpenedAlone: false, singleView: undefined },
  ])(
    'goes back to the parent view as it was opened (alone: $isParentViewOpenedAlone)',
    ({ isParentViewOpenedAlone, singleView }) => {
      expect(
        getSearchParamsOfParentIndex({
          url: '/object/company/record',
          isParentViewOpenedAlone,
        }),
      ).toEqual({ viewId: 'parent-view', singleView });
    },
  );

  it('follows the URL when it names the view', () => {
    expect(
      getSearchParamsOfParentIndex({
        url: '/object/company/record?viewId=url-view',
        isParentViewOpenedAlone: true,
      }),
    ).toEqual({ viewId: 'url-view', singleView: undefined });
  });
});
