import 'cross-fetch/polyfill';

import { act, renderHook } from '@testing-library/react';
import { Provider, createStore } from 'jotai';
import { type ReactNode, createContext, useContext } from 'react';
import {
  createMemoryRouter,
  createPath,
  Outlet,
  RouterProvider,
  useLocation,
} from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';

import { AppNavigatorProvider } from '@/app/components/AppNavigatorProvider';
import { SplitViewCommandScope } from '@/command-menu-item/engine-command/components/SplitViewCommandScope';
import { useOpenRecord } from '@/object-record/hooks/useOpenRecord';
import { useNavigateToAdjacentRecord } from '@/object-record/record-show/hooks/useNavigateToAdjacentRecord';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({ openRecordInSidePanel: jest.fn() }),
}));

const CommandSubjectContext = createContext<ReactNode>(null);

const WorkspaceCommandLayout = () => (
  <>
    <Outlet />
    <SplitViewCommandScope pane="second">
      {useContext(CommandSubjectContext)}
    </SplitViewCommandScope>
  </>
);

it('follows the current pane during pagination and opens a pending creation after the split closes', async () => {
  const store = createStore();
  const person = getMockObjectMetadataItemOrThrow('person');
  const router = createMemoryRouter(
    [
      {
        element: <Outlet />,
        children: [
          {
            element: <WorkspaceCommandLayout />,
            children: [{ path: '*', element: null }],
          },
        ],
      },
    ],
    {
      initialEntries: [
        '/objects/companies/split/object/person/one?viewId=accounts&split.viewId=team',
      ],
    },
  );
  const { result } = renderHook(
    () => ({
      location: useLocation(),
      navigateToAdjacentRecord: useNavigateToAdjacentRecord('person'),
      openRecord: useOpenRecord(person),
    }),
    {
      wrapper: ({ children }) => (
        <Provider store={store}>
          <CommandSubjectContext.Provider value={children}>
            <AppNavigatorProvider router={router}>
              <RouterProvider router={router} />
            </AppNavigatorProvider>
          </CommandSubjectContext.Provider>
        </Provider>
      ),
    },
  );

  expect(createPath(result.current.location)).toBe(
    '/object/person/one?viewId=team',
  );
  const { openRecord: openCreatedRecord, navigateToAdjacentRecord } =
    result.current;
  await act(() =>
    router.navigate(
      '/objects/tasks/split/object/person/two?viewId=open&split.viewId=other',
    ),
  );
  expect(createPath(result.current.location)).toBe(
    '/object/person/two?viewId=other',
  );
  await act(() => navigateToAdjacentRecord('three'));
  expect(createPath(router.state.location)).toBe(
    '/objects/tasks/split/object/person/three?viewId=open&split.viewId=other',
  );

  await act(() => router.navigate('/objects/tasks'));
  await act(() =>
    openCreatedRecord({
      recordId: 'created',
      openRecordIn: OpenRecordIn.RECORD_PAGE,
    }),
  );
  expect(createPath(router.state.location)).toBe('/object/person/created');
});
