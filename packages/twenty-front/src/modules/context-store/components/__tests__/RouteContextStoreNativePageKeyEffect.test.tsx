import { render } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type NativePageKey } from 'twenty-shared/types';

import { RouteContextStoreNativePageKeyEffect } from '@/context-store/components/RouteContextStoreNativePageKeyEffect';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentNativePageKeyComponentState } from '@/context-store/states/contextStoreCurrentNativePageKeyComponentState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const getMainContextStoreNativePageKey = () =>
  jotaiStore.get(
    contextStoreCurrentNativePageKeyComponentState.atomFamily({
      instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
    }),
  );

const renderEffect = (nativePageKey: NativePageKey | null) => (
  <JotaiProvider store={jotaiStore}>
    <RouteContextStoreNativePageKeyEffect nativePageKey={nativePageKey} />
  </JotaiProvider>
);

describe('RouteContextStoreNativePageKeyEffect', () => {
  it('clears the native page when leaving a workflow page', () => {
    const { rerender } = render(renderEffect('workflows'));

    expect(getMainContextStoreNativePageKey()).toBe('workflows');

    rerender(renderEffect(null));

    expect(getMainContextStoreNativePageKey()).toBeNull();
  });
});
