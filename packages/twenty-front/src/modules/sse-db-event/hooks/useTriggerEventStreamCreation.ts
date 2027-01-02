import { isSessionSupersededGraphQLError } from '@/apollo/utils/isSessionSupersededGraphQLError';
import { isUnauthenticatedGraphQLError } from '@/apollo/utils/isUnauthenticatedGraphQLError';
import { useHandleUnauthenticatedSession } from '@/auth/hooks/useHandleUnauthenticatedSession';
import { getSessionGeneration } from '@/auth/utils/getSessionGeneration';
import { dispatchBrowserEvent } from '@/browser-event/utils/dispatchBrowserEvent';
import { dispatchQueueJobEventsFromSseToBrowserEvents } from '@/sse-db-event/utils/dispatchQueueJobEventsFromSseToBrowserEvents';
import { SSE_CLIENT_RECONNECTED_EVENT_NAME } from '@/sse-db-event/constants/SseClientReconnectedEventName';
import { ON_EVENT_SUBSCRIPTION } from '@/sse-db-event/graphql/subscriptions/OnEventSubscription';
import { useDispatchMetadataEventsFromSseToBrowserEvents } from '@/sse-db-event/hooks/useDispatchMetadataEventsFromSseToBrowserEvents';
import { useDispatchObjectRecordEventsFromSseToBrowserEvents } from '@/sse-db-event/hooks/useDispatchObjectRecordEventsFromSseToBrowserEvents';
import { useTriggerOptimisticEffectFromSseEvents } from '@/sse-db-event/hooks/useTriggerOptimisticEffectFromSseEvents';
import { disposeFunctionForEventStreamState } from '@/sse-db-event/states/disposeFunctionByEventStreamMapState';
import { isCreatingSseEventStreamState } from '@/sse-db-event/states/isCreatingSseEventStreamState';
import { isDestroyingEventStreamState } from '@/sse-db-event/states/isDestroyingEventStreamState';
import { lastSseEventReceivedTimestampState } from '@/sse-db-event/states/lastSseEventReceivedTimestampState';
import { shouldDestroyEventStreamState } from '@/sse-db-event/states/shouldDestroyEventStreamState';
import { sseClientState } from '@/sse-db-event/states/sseClientState';
import { sseEventStreamCreatedAtState } from '@/sse-db-event/states/sseEventStreamCreatedAtState';
import { sseEventStreamIdState } from '@/sse-db-event/states/sseEventStreamIdState';
import { sseEventStreamReadyState } from '@/sse-db-event/states/sseEventStreamReadyState';
import { isCurrentEventStream } from '@/sse-db-event/utils/isCurrentEventStream';
import { isGracefullyHandledEventStreamError } from '@/sse-db-event/utils/isGracefullyHandledEventStreamError';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { captureException } from '@/error-handler/utils/sentryReporter';
import { isNonEmptyString } from '@sniptt/guards';
import { print, type ExecutionResult } from 'graphql';

import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { v4 } from 'uuid';
import { type EventSubscription } from '~/generated-metadata/graphql';
import { getGraphqlErrorExtensionsFromError } from '~/utils/get-graphql-error-extensions-from-error.util';

export const useTriggerEventStreamCreation = () => {
  const store = useStore();
  const setIsCreatingSseEventStream = useSetAtomState(
    isCreatingSseEventStreamState,
  );

  const { dispatchMetadataEventsFromSseToBrowserEvents } =
    useDispatchMetadataEventsFromSseToBrowserEvents();

  const { dispatchObjectRecordEventsFromSseToBrowserEvents } =
    useDispatchObjectRecordEventsFromSseToBrowserEvents();

  const { triggerOptimisticEffectFromSseEvents } =
    useTriggerOptimisticEffectFromSseEvents();

  const { handleUnauthenticatedSession } = useHandleUnauthenticatedSession();

  const triggerEventStreamCreation = useCallback(() => {
    const sseClient = store.get(sseClientState.atom);

    const isCreatingSseEventStream = store.get(
      isCreatingSseEventStreamState.atom,
    );

    const isDestroyingEventStream = store.get(
      isDestroyingEventStreamState.atom,
    );

    const currentSseEventStreamId = store.get(sseEventStreamIdState.atom);

    if (
      isCreatingSseEventStream ||
      isDestroyingEventStream ||
      !isDefined(sseClient) ||
      isNonEmptyString(currentSseEventStreamId)
    ) {
      return;
    }

    setIsCreatingSseEventStream(true);

    const newSseEventStreamId = v4();

    store.set(sseEventStreamCreatedAtState.atom, Date.now());
    store.set(sseEventStreamIdState.atom, newSseEventStreamId);
    store.set(sseEventStreamReadyState.atom, false);

    const isRecreatedEventStream = isDefined(
      store.get(lastSseEventReceivedTimestampState.atom),
    );

    const sessionGeneration = getSessionGeneration();

    let hasReceivedFirstEvent = false;

    const handleFirstEventReceived = () => {
      if (hasReceivedFirstEvent) {
        return;
      }

      hasReceivedFirstEvent = true;
      store.set(sseEventStreamReadyState.atom, true);

      if (isRecreatedEventStream) {
        dispatchBrowserEvent(SSE_CLIENT_RECONNECTED_EVENT_NAME);
      }
    };

    const dispose = sseClient.subscribe(
      {
        query: print(ON_EVENT_SUBSCRIPTION),
        variables: {
          eventStreamId: newSseEventStreamId,
        },
      },
      {
        next: (
          value: ExecutionResult<{
            onEventSubscription: EventSubscription;
          }>,
        ) => {
          store.set(lastSseEventReceivedTimestampState.atom, Date.now());

          if (isDefined(value?.errors) && Array.isArray(value.errors)) {
            if (
              !isCurrentEventStream({
                store,
                eventStreamId: newSseEventStreamId,
              })
            ) {
              return;
            }

            const extensions = getGraphqlErrorExtensionsFromError(
              value.errors[0],
            );

            if (
              !isGracefullyHandledEventStreamError({
                subCode: extensions?.subCode,
                code: extensions?.code,
              })
            ) {
              captureException(
                new Error(
                  doNotTranslate(
                    `SSE subscription error: ${value.errors[0]?.message}`,
                  ),
                ),
              );
            }

            store.set(shouldDestroyEventStreamState.atom, true);

            if (
              value.errors.some(isUnauthenticatedGraphQLError) &&
              !value.errors.some(isSessionSupersededGraphQLError) &&
              sessionGeneration === getSessionGeneration()
            ) {
              handleUnauthenticatedSession();
            }

            return;
          }

          try {
            handleFirstEventReceived();

            const eventSubscription = value?.data?.onEventSubscription;

            const objectRecordEventsWithQueryIds =
              eventSubscription?.objectRecordEventsWithQueryIds ?? [];

            const metadataEvents = eventSubscription?.metadataEvents ?? [];

            const queueJobEvents = eventSubscription?.queueJobEvents ?? [];

            const objectRecordEvents = objectRecordEventsWithQueryIds.map(
              (item) => item.objectRecordEvent,
            );

            dispatchMetadataEventsFromSseToBrowserEvents(metadataEvents);

            dispatchQueueJobEventsFromSseToBrowserEvents(queueJobEvents);

            triggerOptimisticEffectFromSseEvents({
              objectRecordEvents,
            });

            dispatchObjectRecordEventsFromSseToBrowserEvents(
              objectRecordEventsWithQueryIds,
            );
          } catch (error) {
            const errorProcessingSSEMessage = new Error(
              doNotTranslate('Error while processing SSE message'),
              { cause: error instanceof Error ? error : undefined },
            );

            captureException(errorProcessingSSEMessage);
          }
        },
        error: (error) => {
          captureException(error);
          store.set(shouldDestroyEventStreamState.atom, true);
        },
        complete: () => {
          if (
            !isCurrentEventStream({ store, eventStreamId: newSseEventStreamId })
          ) {
            return;
          }

          store.set(shouldDestroyEventStreamState.atom, true);
        },
      },
    );

    store.set(disposeFunctionForEventStreamState.atom, { dispose });

    setIsCreatingSseEventStream(false);
  }, [
    dispatchMetadataEventsFromSseToBrowserEvents,
    dispatchObjectRecordEventsFromSseToBrowserEvents,
    handleUnauthenticatedSession,
    setIsCreatingSseEventStream,
    triggerOptimisticEffectFromSseEvents,
    store,
  ]);

  return {
    triggerEventStreamCreation,
  };
};
