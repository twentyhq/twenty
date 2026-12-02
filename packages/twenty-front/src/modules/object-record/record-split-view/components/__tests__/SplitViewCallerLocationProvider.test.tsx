import 'cross-fetch/polyfill';

import { act, render, screen } from '@testing-library/react';
import {
  createMemoryRouter,
  RouterProvider,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { SplitViewCallerLocationProvider } from '@/object-record/record-split-view/components/SplitViewCallerLocationProvider';
import { useSplitViewRoute } from '@/object-record/record-split-view/hooks/useSplitViewRoute';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { getSplitViewSecondPaneCloseNavigation } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneCloseNavigation';

const CallerState = ({ pane }: { pane: string }) => (
  <output aria-label={pane}>{JSON.stringify(useLocation().state)}</output>
);
const PaneStates = () => {
  const split = useSplitViewRoute();
  return (
    <>
      <SplitViewCallerLocationProvider>
        <CallerState pane="first" />
      </SplitViewCallerLocationProvider>
      {split && (
        <Routes location={split.paneLocations.secondPaneLocation}>
          <Route path="*" element={<CallerState pane="second" />} />
        </Routes>
      )}
    </>
  );
};

it('preserves caller state in native pane locations, standalone records and browser history', async () => {
  const listPath = '/objects/companies/split/object/company/a';
  const router = createMemoryRouter([{ path: '*', element: <PaneStates /> }], {
    initialEntries: [{ pathname: listPath, state: 'list-entry' }],
  });
  render(<RouterProvider router={router} />);

  const principalOutput = screen.getByLabelText('first');
  const paneLocations = getSplitViewPaneLocations(router.state.location);
  assertIsDefinedOrThrow(paneLocations);
  const target = getSplitViewNavigation({
    splitView: { paneLocations, splitViewHistoryState: {} },
    pane: 'second',
    to: '/object/person/b',
    state: ['record-entry'],
  });
  await act(() => router.navigate(target.to, { state: target.state }));
  expect(screen.getByLabelText('first')).toBe(principalOutput);
  expect(principalOutput).toHaveTextContent('["record-entry"]');
  expect(screen.getByLabelText('second')).toHaveTextContent('["record-entry"]');
  expect(
    getSplitViewHistoryState(router.state.location.state).initialListPath,
  ).toBe('/objects/companies');

  await act(() => router.navigate(-1));
  expect(screen.getByLabelText('second')).toHaveTextContent('"list-entry"');
  await act(() => router.navigate(1));
  expect(screen.getByLabelText('first')).toHaveTextContent('["record-entry"]');

  const recordPanes = getSplitViewPaneLocations(router.state.location);
  assertIsDefinedOrThrow(recordPanes);
  const close = getSplitViewSecondPaneCloseNavigation({
    paneLocations: {
      firstPaneLocation: {
        ...recordPanes.firstPaneLocation,
        state: ['record-entry'],
      },
    },
    splitViewHistoryState: {},
  });
  await act(() => router.navigate(close.path, { state: close.state }));
  expect(screen.getByLabelText('first')).toHaveTextContent('["record-entry"]');
  expect(
    getSplitViewHistoryState(router.state.location.state)
      .standaloneRecordPathname,
  ).toBe('/object/company/a');
  router.dispose();
});
