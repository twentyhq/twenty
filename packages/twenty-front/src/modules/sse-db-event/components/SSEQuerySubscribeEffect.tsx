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
import { doNotTranslate } from 'twenty-shared/i18n';
import { useDebouncedCallback } from 'use-debounce';
import { UpdateEventStreamQueriesDocument } from '~/generated-metadata/graphql';
import { getGraphqlErrorExtensionsFromError } from '~/utils/get-graphql-error-extensions-from-error.util';

type QueryListenerAction = 'add' | 'remove';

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

  const handleError = useCallback(
    (error: unknown) => {
      const extensions = getGraphqlErrorExtensionsFromError(error);

      if (
        !isGracefullyHandledEventStreamError({
          subCode: extensions?.subCode,
          code: extensions?.code,
        })
      ) {
        captureException(
          new Error(
            doNotTranslate(
              `Unhandled error for event stream: ${
                error instanceof Error ? error.message : String(error)
              }`,
            ),
            { cause: error },
          ),
        );
      }

      store.set(shouldDestroyEventStreamState.atom, true);
    },
    [store],
  );

  const syncQueryListeners = useCallback(
    async (eventStreamId: string, action: QueryListenerAction) => {
      if (
        !isCurrentEventStream({ store, eventStreamId }) ||
        !store.get(sseEventStreamReadyState.atom)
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
        const result = await updateEventStreamQueries({
          variables: {
            input: { eventStreamId, queriesToAdd, queryIdsToRemove },
          },
        });

        if (!isCurrentEventStream({ store, eventStreamId })) {
          return;
        }

        if (!result.data?.updateEventStreamQueries) {
          store.set(shouldDestroyEventStreamState.atom, true);

          return;
        }
      } catch (error) {
        if (isCurrentEventStream({ store, eventStreamId })) {
          handleError(error);
        }

        return;
      }

      const removedIds = new Set(queryIdsToRemove);

      store.set(activeQueryListenersState.atom, (currentActive) => [
        ...currentActive.filter(({ queryId }) => !removedIds.has(queryId)),
        ...queriesToAdd,
      ]);
    },
    [handleError, store, updateEventStreamQueries],
  );

  const queryListenersSyncQueuesByEventStreamId = useMemo(
    () => createSerialTaskQueuesByKey(),
    [],
  );

  const enqueueQueryListenersSync = useCallback(
    (action: QueryListenerAction) => {
      const eventStreamId = store.get(sseEventStreamIdState.atom);

      if (!isNonEmptyString(eventStreamId)) {
        return;
      }

      void queryListenersSyncQueuesByEventStreamId.enqueue({
        key: eventStreamId,
        task: () => syncQueryListeners(eventStreamId, action),
      });
    },
    [queryListenersSyncQueuesByEventStreamId, store, syncQueryListeners],
  );

  const debouncedEnqueueSyncRemovals = useDebouncedCallback(
    () => enqueueQueryListenersSync('remove'),
    200,
    { leading: false },
  );

  useEffect(() => {
    if (!isNonEmptyString(sseEventStreamId) || !sseEventStreamReady) {
      return;
    }

    if (
      getMissingQueryListeners(requiredQueryListeners, activeQueryListeners)
        .length > 0
    ) {
      enqueueQueryListenersSync('add');
    }

    if (
      getMissingQueryListeners(activeQueryListeners, requiredQueryListeners)
        .length > 0
    ) {
      debouncedEnqueueSyncRemovals();
    }
  }, [
    sseEventStreamId,
    sseEventStreamReady,
    requiredQueryListeners,
    activeQueryListeners,
    enqueueQueryListenersSync,
    debouncedEnqueueSyncRemovals,
  ]);

  return null;
};
