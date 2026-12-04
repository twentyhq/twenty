import { createStore } from 'jotai';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';

const testContextStoreComponentState = createContextStoreComponentState<
  string | undefined
>({
  key: 'testContextStoreComponentState',
  defaultValue: undefined,
});

const mainAtom = testContextStoreComponentState.atomFamily({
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
    store.set(mainAtom, 'view-1');
    showPage({ store, panePageInstanceId: 'page-2' });

    expect(store.get(mainAtom)).toBeUndefined();
    expect(
      store.get(
        testContextStoreComponentState.atomFamily({ instanceId: 'page-1' }),
      ),
    ).toBe('view-1');
  });

  it('should only notify main readers when the value differs between the two pages', () => {
    const store = createStore();
    const onMainValueChange = jest.fn();

    for (const instanceId of ['page-1', 'page-2']) {
      store.set(
        testContextStoreComponentState.atomFamily({ instanceId }),
        'view-1',
      );
    }
    store.set(
      testContextStoreComponentState.atomFamily({ instanceId: 'page-3' }),
      'view-3',
    );
    showPage({ store, panePageInstanceId: 'page-1' });
    store.sub(mainAtom, onMainValueChange);

    showPage({ store, panePageInstanceId: 'page-2' });

    expect(onMainValueChange).not.toHaveBeenCalled();

    showPage({ store, panePageInstanceId: 'page-3' });

    expect(onMainValueChange).toHaveBeenCalledTimes(1);
  });
});
