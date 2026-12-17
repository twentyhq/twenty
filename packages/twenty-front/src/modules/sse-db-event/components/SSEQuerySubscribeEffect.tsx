import { activeQueryListenersState } from '@/sse-db-event/states/activeQueryListenersState';
import { requiredQueryListenersState } from '@/sse-db-event/states/requiredQueryListenersState';
import { shouldDestroyEventStreamState } from '@/sse-db-event/states/shouldDestroyEventStreamState';
import { sseEventStreamIdState } from '@/sse-db-event/states/sseEventStreamIdState';
import { sseEventStreamReadyState } from '@/sse-db-event/states/sseEventStreamReadyState';
import { createSerialTaskQueuesByKey } from '@/sse-db-event/utils/createSerialTaskQueuesByKey';
import { isCurrentEventStream } from '@/sse-db-event/utils/isCurrentEventStream';
import { isGracefullyHandledEventStreamError } from '@/sse-db-event/utils/isGracefullyHandledEventStreamError';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { captureException } from '@sentry/react';
import { useMutation } from '@apollo/client/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useCallback, useEffect, useMemo } from 'react';
import { BACKEND_BATCH_REQUEST_MAX_COUNT } from 'twenty-shared/constants';
import { useDebouncedCallback } from 'use-debounce';
import { UpdateEventStreamQueriesDocument } from '~/generated-metadata/graphql';
import { getGraphqlErrorExtensionsFromError } from '~/utils/get-graphql-error-extensions-from-error.util';

const getMissingQueryListeners = <TListener extends { queryId: string }>(
  listeners: TListener[],
  otherListeners: TListener[],
) => {
  const otherIds = new Set(otherListeners.map(({ queryId }) => queryId));

  return listeners
    .filter(({ queryId }) => !otherIds.has(queryId))
    .slice(0, BACKEND_BATCH_REQUEST_MAX_COUNT);
};

export const SSEQuerySubscribeEffect = () => {
  const store = useStore();
  const sseEventStreamId = useAtomStateValue(sseEventStreamIdState);
  const sseEventStreamReady = useAtomStateValue(sseEventStreamReadyState);

  const [updateEventStreamQueries] = useMutation(
    UpdateEventStreamQueriesDocument,
  );

  const requiredQueryListeners = useAtomStateValue(requiredQueryListenersState);
  const activeQueryListeners = useAtomStateValue(activeQueryListenersState);

  const queues = useMemo(() => createSerialTaskQueuesByKey(), []);

  const syncQueryListeners = useCallback(
    async (eventStreamId: string, action: 'add' | 'remove') => {
      if (
        !isCurrentEventStream({ store, eventStreamId }) ||
        !store.get(sseEventStreamReadyState.atom) ||
        store.get(shouldDestroyEventStreamState.atom)
      ) {
        return;
      }

      const required = store.get(requiredQueryListenersState.atom);
      const active = store.get(activeQueryListenersState.atom);
      const queriesToAdd =
        action === 'add' ? getMissingQueryListeners(required, active) : [];
      const queryIdsToRemove =
        action === 'remove'
          ? getMissingQueryListeners(active, required).map(
              ({ queryId }) => queryId,
            )
          : [];

      if (queriesToAdd.length === 0 && queryIdsToRemove.length === 0) {
        return;
      }

      try {
        const { data } = await updateEventStreamQueries({
          variables: {
            input: { eventStreamId, queriesToAdd, queryIdsToRemove },
          },
        });

        if (!isCurrentEventStream({ store, eventStreamId })) {
          return;
        }

        if (!data?.updateEventStreamQueries) {
          store.set(shouldDestroyEventStreamState.atom, true);

          return;
        }
      } catch (error) {
        if (!isCurrentEventStream({ store, eventStreamId })) {
          return;
        }

        if (
          !isGracefullyHandledEventStreamError(
            getGraphqlErrorExtensionsFromError(error) ?? {},
          )
        ) {
          captureException(error);
        }

        store.set(shouldDestroyEventStreamState.atom, true);

        return;
      }

      const removedIds = new Set(queryIdsToRemove);

      store.set(activeQueryListenersState.atom, (currentActive) =>
        action === 'add'
          ? [...currentActive, ...queriesToAdd]
          : currentActive.filter(({ queryId }) => !removedIds.has(queryId)),
      );
    },
    [store, updateEventStreamQueries],
  );

  const enqueueRemovals = useDebouncedCallback((eventStreamId: string) => {
    void queues.enqueue({
      key: eventStreamId,
      task: () => syncQueryListeners(eventStreamId, 'remove'),
    });
  }, 200);

  useEffect(() => {
    if (!isNonEmptyString(sseEventStreamId) || !sseEventStreamReady) {
      return;
    }

    if (
      getMissingQueryListeners(requiredQueryListeners, activeQueryListeners)
        .length > 0
    ) {
      void queues.enqueue({
        key: sseEventStreamId,
        task: () => syncQueryListeners(sseEventStreamId, 'add'),
      });
    }

    if (
      getMissingQueryListeners(activeQueryListeners, requiredQueryListeners)
        .length > 0
    ) {
      enqueueRemovals(sseEventStreamId);
    }
  }, [
    sseEventStreamId,
    sseEventStreamReady,
    requiredQueryListeners,
    activeQueryListeners,
    queues,
    syncQueryListeners,
    enqueueRemovals,
  ]);

  return null;
};
