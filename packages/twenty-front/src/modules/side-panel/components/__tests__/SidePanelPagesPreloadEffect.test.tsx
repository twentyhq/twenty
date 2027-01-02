import { act, render } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { isRecordTableInitialLoadingComponentState } from '@/object-record/record-table/states/isRecordTableInitialLoadingComponentState';
import { SidePanelPagesPreloadEffect } from '@/side-panel/components/SidePanelPagesPreloadEffect';
import { preloadSidePanelPages } from '@/side-panel/utils/preloadSidePanelPages';

jest.mock('@/side-panel/utils/preloadSidePanelPages');

const renderPreloadEffect = () => {
  const store = createStore();

  render(
    <JotaiProvider store={store}>
      <SidePanelPagesPreloadEffect />
    </JotaiProvider>,
  );

  const setIsRecordTableInitialLoading = (isLoading: boolean) =>
    act(() =>
      store.set(
        isRecordTableInitialLoadingComponentState.atomFamily({
          instanceId: store.get(
            recordIndexIdFromContextStoreComponentSelector.selectorFamily({
              instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
            }),
          ),
        }),
        isLoading,
      ),
    );

  return { setIsRecordTableInitialLoading };
};

describe('SidePanelPagesPreloadEffect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should preload once the first records are loaded, and only once', () => {
    const { setIsRecordTableInitialLoading } = renderPreloadEffect();

    expect(preloadSidePanelPages).not.toHaveBeenCalled();

    setIsRecordTableInitialLoading(false);

    expect(preloadSidePanelPages).toHaveBeenCalledTimes(1);

    setIsRecordTableInitialLoading(true);
    setIsRecordTableInitialLoading(false);
    act(() => jest.runAllTimers());

    expect(preloadSidePanelPages).toHaveBeenCalledTimes(1);
  });

  it('should preload after a delay on a page without a record table', () => {
    renderPreloadEffect();

    expect(preloadSidePanelPages).not.toHaveBeenCalled();

    act(() => jest.runAllTimers());

    expect(preloadSidePanelPages).toHaveBeenCalledTimes(1);
  });
});
