import 'cross-fetch/polyfill';

import { act, render } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import {
  createMemoryRouter,
  RouterProvider,
  useLocation,
} from 'react-router-dom';

import { SplitViewSecondPaneRevealEffect } from '@/object-record/record-split-view/components/SplitViewSecondPaneRevealEffect';

import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { useSplitViewPaneVisibility } from '@/object-record/record-split-view/hooks/useSplitViewPaneVisibility';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

it('reveals only for a newly committed reveal request and leaves browser history traversal alone', async () => {
  const store = createStore();
  const person = getMockObjectMetadataItemOrThrow('person');
  const hiddenPane = splitViewHiddenPaneFamilyState.atomFamily(person.id);
  const metadata = metadataStoreState.atomFamily('objectMetadataItems');
  store.set(metadata, { current: [], draft: [], status: 'empty' });
  store.set(hiddenPane, 'second');

  const RevealOnNavigation = () => {
    const { revealSecondPane } = useSplitViewPaneVisibility({
      type: 'list',
      objectNamePlural: 'people',
      pathname: '/objects/people',
    });
    return (
      <SplitViewSecondPaneRevealEffect
        revealId={useLocation().state?.secondPaneRevealId}
        revealSecondPane={revealSecondPane}
      />
    );
  };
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
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  await act(() =>
    router.navigate('/first', { state: { secondPaneRevealId: 'first' } }),
  );
  expect(store.get(hiddenPane)).toBe('second');
  act(() =>
    store.set(metadata, { current: [person], draft: [], status: 'up-to-date' }),
  );
  expect(store.get(hiddenPane)).toBeNull();

  act(() => store.set(hiddenPane, 'second'));
  let pendingNavigation: Promise<void> | undefined;
  act(() => {
    pendingNavigation = router.navigate('/pending', {
      state: { secondPaneRevealId: 'superseded' },
    });
  });
  expect(router.state.navigation.location?.pathname).toBe('/pending');
  expect(store.get(hiddenPane)).toBe('second');

  await act(async () => {
    await router.navigate('/second', {
      state: { secondPaneRevealId: 'second' },
    });
    await pendingNavigation;
  });
  expect(store.get(hiddenPane)).toBeNull();
  act(() => store.set(hiddenPane, 'second'));
  await act(() => router.navigate(-1));
  expect(store.get(hiddenPane)).toBe('second');
  router.dispose();
});
