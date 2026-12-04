import { createStore } from 'jotai';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';

const mainCurrentViewIdAtom =
  contextStoreCurrentViewIdComponentState.atomFamily({
    instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
  });

const showPage = ({
  store,
  panePageInstanceId,
}: {
  store: ReturnType<typeof createStore>;
  panePageInstanceId: string;
}) =>
  store.set(panePageHistoryState.atom, {
    entries: [
      {
        locationKey: panePageInstanceId,
        pathname: `/${panePageInstanceId}`,
        panePageInstanceIds: { first: panePageInstanceId, second: null },
      },
    ],
    currentEntryIndex: 0,
  });

describe('createContextStoreComponentState', () => {
  it('should read and write the page shown by the main pane through the main instance id', () => {
    const store = createStore();

    showPage({ store, panePageInstanceId: 'page-1' });
    store.set(mainCurrentViewIdAtom, 'view-1');
    showPage({ store, panePageInstanceId: 'page-2' });

    expect(store.get(mainCurrentViewIdAtom)).toBeUndefined();
    expect(
      store.get(
        contextStoreCurrentViewIdComponentState.atomFamily({
          instanceId: 'page-1',
        }),
      ),
    ).toBe('view-1');
  });

  it('should only notify main readers when the value differs between the two pages', () => {
    const store = createStore();
    const onMainCurrentViewIdChange = jest.fn();

    for (const instanceId of ['page-1', 'page-2']) {
      store.set(
        contextStoreCurrentViewIdComponentState.atomFamily({ instanceId }),
        'view-1',
      );
    }
    store.set(
      contextStoreCurrentViewIdComponentState.atomFamily({
        instanceId: 'page-3',
      }),
      'view-3',
    );
    showPage({ store, panePageInstanceId: 'page-1' });
    store.sub(mainCurrentViewIdAtom, onMainCurrentViewIdChange);

    showPage({ store, panePageInstanceId: 'page-2' });

    expect(onMainCurrentViewIdChange).not.toHaveBeenCalled();

    showPage({ store, panePageInstanceId: 'page-3' });

    expect(onMainCurrentViewIdChange).toHaveBeenCalledTimes(1);
  });

  it('should keep the other fields and not notify their readers when one field is written', () => {
    const store = createStore();
    const onMainCurrentViewIdChange = jest.fn();

    showPage({ store, panePageInstanceId: 'page-1' });
    store.set(mainCurrentViewIdAtom, 'view-1');
    store.sub(mainCurrentViewIdAtom, onMainCurrentViewIdChange);

    store.set(
      contextStoreNumberOfSelectedRecordsComponentState.atomFamily({
        instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      }),
      2,
    );

    expect(store.get(mainCurrentViewIdAtom)).toBe('view-1');
    expect(onMainCurrentViewIdChange).not.toHaveBeenCalled();
  });
});
