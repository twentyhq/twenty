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
import { useApolloClient } from '@apollo/client/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useCallback, useEffect, useMemo } from 'react';
import { BACKEND_BATCH_REQUEST_MAX_COUNT } from 'twenty-shared/constants';
import { UpdateEventStreamQueriesDocument } from '~/generated-metadata/graphql';
import { getGraphqlErrorExtensionsFromError } from '~/utils/get-graphql-error-extensions-from-error.util';

export const SSEQuerySubscribeEffect = () => {
  const client = useApolloClient();
  const store = useStore();
  const sseEventStreamId = useAtomStateValue(sseEventStreamIdState);
  const sseEventStreamReady = useAtomStateValue(sseEventStreamReadyState);

  const requiredQueryListeners = useAtomStateValue(requiredQueryListenersState);
  const activeQueryListeners = useAtomStateValue(activeQueryListenersState);

  const queues = useMemo(() => createSerialTaskQueuesByKey(), []);

  const syncQueryListeners = useCallback(
    async ({
      eventStreamId,
      action,
    }: {
      eventStreamId: string;
      action: 'add' | 'remove';
    }) => {
      if (
        !isCurrentEventStream({ store, eventStreamId }) ||
        !store.get(sseEventStreamReadyState.atom) ||
        store.get(shouldDestroyEventStreamState.atom)
      ) {
        return;
      }

      const required = store.get(requiredQueryListenersState.atom);
      const active = store.get(activeQueryListenersState.atom);
      const isAdding = action === 'add';
      const existingIds = new Set(
        (isAdding ? active : required).map(({ queryId }) => queryId),
      );
      const pending = (isAdding ? required : active)
        .filter(({ queryId }) => !existingIds.has(queryId))
        .slice(0, BACKEND_BATCH_REQUEST_MAX_COUNT);

      if (pending.length === 0) {
        return;
      }

      const queriesToAdd = isAdding ? pending : [];
      const queryIdsToRemove = isAdding
        ? []
        : pending.map(({ queryId }) => queryId);
      let isStreamUpdated = false;

      try {
        const { data } = await client.mutate({
          mutation: UpdateEventStreamQueriesDocument,
          variables: {
            input: { eventStreamId, queriesToAdd, queryIdsToRemove },
          },
        });
        isStreamUpdated = data?.updateEventStreamQueries ?? false;
      } catch (error) {
        if (
          isCurrentEventStream({ store, eventStreamId }) &&
          !isGracefullyHandledEventStreamError(
            getGraphqlErrorExtensionsFromError(error) ?? {},
          )
        ) {
          captureException(error);
        }
      }

      if (!isCurrentEventStream({ store, eventStreamId })) {
        return;
      }

      if (!isStreamUpdated) {
        store.set(shouldDestroyEventStreamState.atom, true);
        return;
      }

      const removedIds = new Set(queryIdsToRemove);

      store.set(activeQueryListenersState.atom, (listeners) =>
        isAdding
          ? [...listeners, ...queriesToAdd]
          : listeners.filter(({ queryId }) => !removedIds.has(queryId)),
      );
    },
    [client, store],
  );

  useEffect(() => {
    if (!isNonEmptyString(sseEventStreamId) || !sseEventStreamReady) {
      return;
    }

    const enqueue = (action: 'add' | 'remove') =>
      queues.enqueue({
        key: sseEventStreamId,
        task: () =>
          syncQueryListeners({ eventStreamId: sseEventStreamId, action }),
      });

    const activeIds = new Set(
      activeQueryListeners.map(({ queryId }) => queryId),
    );
    const requiredIds = new Set(
      requiredQueryListeners.map(({ queryId }) => queryId),
    );

    if (requiredQueryListeners.some(({ queryId }) => !activeIds.has(queryId))) {
      void enqueue('add');
    }

    if (activeQueryListeners.some(({ queryId }) => !requiredIds.has(queryId))) {
      const timeout = setTimeout(() => void enqueue('remove'), 200);

      return () => clearTimeout(timeout);
    }
  }, [
    sseEventStreamId,
    sseEventStreamReady,
    requiredQueryListeners,
    activeQueryListeners,
    queues,
    syncQueryListeners,
  ]);

  return null;
};
