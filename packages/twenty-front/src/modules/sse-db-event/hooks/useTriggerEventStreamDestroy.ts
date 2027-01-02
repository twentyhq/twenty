import { activeQueryListenersState } from '@/sse-db-event/states/activeQueryListenersState';
import { disposeFunctionForEventStreamState } from '@/sse-db-event/states/disposeFunctionByEventStreamMapState';
import { eventStreamBackoffState } from '@/sse-db-event/states/eventStreamBackoffState';
import { isCreatingSseEventStreamState } from '@/sse-db-event/states/isCreatingSseEventStreamState';
import { isDestroyingEventStreamState } from '@/sse-db-event/states/isDestroyingEventStreamState';
import { shouldDestroyEventStreamState } from '@/sse-db-event/states/shouldDestroyEventStreamState';
import { sseEventStreamCreatedAtState } from '@/sse-db-event/states/sseEventStreamCreatedAtState';
import { sseEventStreamIdState } from '@/sse-db-event/states/sseEventStreamIdState';
import { sseEventStreamReadyState } from '@/sse-db-event/states/sseEventStreamReadyState';
import { getNextEventStreamBackoff } from '@/sse-db-event/utils/getNextEventStreamBackoff';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { isNonEmptyString } from '@sniptt/guards';
import { useCallback } from 'react';
import { useStore } from 'jotai';

export const useTriggerEventStreamDestroy = () => {
  const store = useStore();
  const setIsDestroyingEventStream = useSetAtomState(
    isDestroyingEventStreamState,
  );

  const triggerEventStreamDestroy = useCallback(() => {
    const isDestroyingEventStream = store.get(
      isDestroyingEventStreamState.atom,
    );

    const isCreatingSseEventStream = store.get(
      isCreatingSseEventStreamState.atom,
    );

    if (isDestroyingEventStream || isCreatingSseEventStream) {
      return;
    }

    setIsDestroyingEventStream(true);

    const eventStreamId = store.get(sseEventStreamIdState.atom);

    const disposeFunctionForEventStream = store.get(
      disposeFunctionForEventStreamState.atom,
    );

    if (isNonEmptyString(eventStreamId)) {
      disposeFunctionForEventStream?.dispose();

      store.set(
        eventStreamBackoffState.atom,
        getNextEventStreamBackoff({
          currentBackoff: store.get(eventStreamBackoffState.atom),
          streamCreatedAt: store.get(sseEventStreamCreatedAtState.atom),
        }),
      );
      store.set(sseEventStreamIdState.atom, null);
      store.set(activeQueryListenersState.atom, []);
      store.set(sseEventStreamReadyState.atom, false);
      store.set(disposeFunctionForEventStreamState.atom, null);
    }

    store.set(shouldDestroyEventStreamState.atom, false);

    setIsDestroyingEventStream(false);
  }, [setIsDestroyingEventStream, store]);

  return {
    triggerEventStreamDestroy,
  };
};
