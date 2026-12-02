import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { useResetRecordIndexSelection } from '@/object-record/record-index/hooks/useResetRecordIndexSelection';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

it('resets the current list in the requested pane even when its metadata arrives after render', () => {
  const store = createStore();
  const person = getMockObjectMetadataItemOrThrow('person');
  const objectMetadataItems = metadataStoreState.atomFamily(
    'objectMetadataItems',
  );
  store.set(objectMetadataItems, { current: [], draft: [], status: 'empty' });
  const firstPane = { instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID };
  const secondPane = { instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID };
  const mainSelection = hasUserSelectedAllRecordsComponentState.atomFamily({
    instanceId: 'people-everyone',
  });
  const secondSelection = hasUserSelectedAllRecordsComponentState.atomFamily({
    instanceId: 'split-view-second-pane-people-everyone',
  });
  const secondSelectionWithoutView =
    hasUserSelectedAllRecordsComponentState.atomFamily({
      instanceId: 'split-view-second-pane-people-',
    });

  for (const pane of [firstPane, secondPane]) {
    store.set(
      contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(pane),
      person.id,
    );
    store.set(
      contextStoreCurrentViewIdComponentState.atomFamily(pane),
      'everyone',
    );
  }
  for (const selection of [
    mainSelection,
    secondSelection,
    secondSelectionWithoutView,
  ]) {
    store.set(selection, true);
  }

  const { result } = renderHook(() => useResetRecordIndexSelection(), {
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
  const { resetRecordIndexSelection } = result.current;

  act(() => resetRecordIndexSelection(secondPane.instanceId));
  expect(store.get(secondSelection)).toBe(true);

  store.set(objectMetadataItems, {
    current: [person],
    draft: [],
    status: 'up-to-date',
  });
  act(() => resetRecordIndexSelection(secondPane.instanceId));
  expect(store.get(secondSelection)).toBe(false);
  expect(store.get(mainSelection)).toBe(true);

  store.set(
    contextStoreCurrentViewIdComponentState.atomFamily(secondPane),
    undefined,
  );
  act(() => resetRecordIndexSelection(secondPane.instanceId));
  expect(store.get(secondSelectionWithoutView)).toBe(false);
});
