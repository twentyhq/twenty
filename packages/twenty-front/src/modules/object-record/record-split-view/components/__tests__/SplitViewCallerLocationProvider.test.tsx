import 'jest-fetch-mock';

import { act, renderHook } from '@testing-library/react';
import { createContext, type ReactNode, useContext } from 'react';
import {
  createMemoryRouter,
  createPath,
  RouterProvider,
  useHref,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { SplitViewPaneProvider } from '@/object-record/record-split-view/components/SplitViewPaneProvider';
import { useSplitViewRoute } from '@/object-record/record-split-view/hooks/useSplitViewRoute';
import { useNavigateApp } from '~/hooks/useNavigateApp';

const TestChildrenContext = createContext<ReactNode>(null);
const FirstPane = () => (
  <SplitViewPaneProvider
    pane="first"
    splitView={useSplitViewRoute()}
    visibility={{
      hiddenPane: null,
      togglePane: undefined,
    }}
  >
    {useContext(TestChildrenContext)}
  </SplitViewPaneProvider>
);

it('keeps canonical hrefs and caller state across pane pushes, query replacements and Back', async () => {
  const initialPath = '/objects/people/split/object/company/a';
  const router = createMemoryRouter([{ path: '*', element: <FirstPane /> }], {
    initialEntries: [
      {
        pathname: initialPath,
        state: {
          source: 'from-list',
          splitView: { initialListPath: '/objects/people' },
        },
      },
    ],
  });
  const { result } = renderHook(
    () => ({
      href: useHref('/object/person/b'),
      location: useLocation(),
      navigate: useNavigate(),
      navigateApp: useNavigateApp(),
    }),
    {
      wrapper: ({ children }) => (
        <TestChildrenContext.Provider value={children}>
          <RouterProvider router={router} />
        </TestChildrenContext.Provider>
      ),
    },
  );

  expect(result.current.href).toBe('/object/person/b');
  const { navigate: initialNavigate, navigateApp: initialNavigateApp } =
    result.current;
  const state = ['customer-board'];
  await act(() =>
    result.current.navigateApp(
      AppPath.RecordShowPage,
      {
        objectNameSingular: 'person',
        objectRecordId: 'b',
      },
      undefined,
      { state, hash: 'activity' },
    ),
  );
  expect(createPath(router.state.location)).toBe(
    '/objects/people/split/object/person/b?split.urlFragment=activity',
  );
  expect(router.state.location.state).toHaveProperty(
    'splitView.secondPaneRevealId',
  );
  expect(result.current.location.state).toEqual(state);
  expect(result.current.navigate).toBe(initialNavigate);
  expect(result.current.navigateApp).toBe(initialNavigateApp);

  await act(() =>
    result.current.navigate('?viewId=mine', {
      replace: true,
      state: result.current.location.state,
    }),
  );
  expect(createPath(router.state.location)).toBe(
    '/objects/people/split/object/person/b?viewId=mine&split.urlFragment=activity',
  );
  await act(() => result.current.navigate(-1));
  expect(result.current.location.pathname).toBe(initialPath);
  expect(result.current.location.state).toEqual({ source: 'from-list' });
  router.dispose();
});
