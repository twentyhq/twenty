import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';

import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { useSplitViewPaneVisibility } from '@/object-record/record-split-view/hooks/useSplitViewPaneVisibility';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type RecordPage } from '@/object-record/types/RecordPage';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

it('enables pane preferences only after the first pane object resolves', () => {
  const store = createStore();
  const person = getMockObjectMetadataItemOrThrow('person');
  const metadataAtom = metadataStoreState.atomFamily('objectMetadataItems');
  const preferenceAtom = splitViewHiddenPaneFamilyState.atomFamily(person.id);
  store.set(metadataAtom, { current: [], draft: [], status: 'empty' });
  store.set(preferenceAtom, 'second');

  const { result, rerender } = renderHook(
    ({ route }: { route?: RecordPage }) => useSplitViewPaneVisibility(route),
    {
      initialProps: {},
      wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
    },
  );
  expect(result.current.togglePane).toBeUndefined();

  rerender({
    route: {
      type: 'list',
      pathname: '/objects/people',
      objectNamePlural: 'people',
    },
  });
  expect(result.current.hiddenPane).toBeNull();
  expect(result.current.togglePane).toBeUndefined();
  expect(result.current.revealSecondPane).toBeUndefined();

  act(() =>
    store.set(metadataAtom, {
      current: [person],
      draft: [],
      status: 'up-to-date',
    }),
  );
  expect(result.current.hiddenPane).toBe('second');
  act(() => result.current.revealSecondPane?.());
  expect(store.get(preferenceAtom)).toBeNull();
});
