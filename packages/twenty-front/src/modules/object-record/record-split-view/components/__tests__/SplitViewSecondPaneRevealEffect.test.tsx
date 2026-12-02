import 'cross-fetch/polyfill';

import { act, render } from '@testing-library/react';
import {
  createMemoryRouter,
  RouterProvider,
  useLocation,
} from 'react-router-dom';

import { SplitViewSecondPaneRevealEffect } from '@/object-record/record-split-view/components/SplitViewSecondPaneRevealEffect';

it('reveals only for a newly committed reveal request and leaves browser history traversal alone', async () => {
  const revealSecondPane = jest.fn();
  const RevealOnNavigation = () => (
    <SplitViewSecondPaneRevealEffect
      revealId={useLocation().state?.secondPaneRevealId}
      revealSecondPane={revealSecondPane}
    />
  );
  const router = createMemoryRouter([
    { path: '*', element: <RevealOnNavigation /> },
    {
      path: '/pending',
      element: <RevealOnNavigation />,
      loader: ({ request }) =>
        new Promise<null>((resolve) => {
          request.signal.addEventListener('abort', () => resolve(null), {
            once: true,
          });
        }),
    },
  ]);
  render(<RouterProvider router={router} />);
  const state = { secondPaneRevealId: 'record-selected' };
  let pendingNavigation: Promise<void> | undefined;
  act(() => {
    pendingNavigation = router.navigate('/pending', {
      state: { secondPaneRevealId: 'superseded' },
    });
  });
  expect(router.state.navigation.location?.pathname).toBe('/pending');
  expect(revealSecondPane).not.toHaveBeenCalled();

  await act(async () => {
    await router.navigate('/first', { state });
    await pendingNavigation;
  });
  expect(revealSecondPane).toHaveBeenCalledTimes(1);

  await act(() =>
    router.navigate('/first?panel=tasks', { state, replace: true }),
  );
  await act(() =>
    router.navigate('/second', {
      state: { secondPaneRevealId: 'another-record' },
    }),
  );
  expect(revealSecondPane).toHaveBeenCalledTimes(2);
  await act(() => router.navigate(-1));
  expect(revealSecondPane).toHaveBeenCalledTimes(2);
  router.dispose();
});
