import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { currentUserState } from '@/auth/states/currentUserState';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { INITIAL_EVENT_STREAM_BACKOFF } from '@/sse-db-event/constants/InitialEventStreamBackoff';
import { useTriggerEventStreamCreation } from '@/sse-db-event/hooks/useTriggerEventStreamCreation';
import { useTriggerEventStreamDestroy } from '@/sse-db-event/hooks/useTriggerEventStreamDestroy';
import { eventStreamBackoffState } from '@/sse-db-event/states/eventStreamBackoffState';
import { isCreatingSseEventStreamState } from '@/sse-db-event/states/isCreatingSseEventStreamState';
import { isDestroyingEventStreamState } from '@/sse-db-event/states/isDestroyingEventStreamState';
import { shouldDestroyEventStreamState } from '@/sse-db-event/states/shouldDestroyEventStreamState';
import { sseEventStreamIdState } from '@/sse-db-event/states/sseEventStreamIdState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { OnboardingStatus } from '~/generated-metadata/graphql';

export const SSEEventStreamEffect = () => {
  const store = useStore();
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const isMinimalMetadataReady = useAtomStateValue(isMinimalMetadataReadyState);

  const sseEventStreamId = useAtomStateValue(sseEventStreamIdState);
  const isCreatingSseEventStream = useAtomStateValue(
    isCreatingSseEventStreamState,
  );
  const shouldDestroyEventStream = useAtomStateValue(
    shouldDestroyEventStreamState,
  );
  const isDestroyingEventStream = useAtomStateValue(
    isDestroyingEventStreamState,
  );

  const isLogged = useIsLogged();
  const currentUser = useAtomStateValue(currentUserState);

  const { triggerEventStreamCreation } = useTriggerEventStreamCreation();
  const { triggerEventStreamDestroy } = useTriggerEventStreamDestroy();

  useEffect(() => {
    const isSseClientAvailable =
      !isCreatingSseEventStream && !isDestroyingEventStream;

    const willCreateEventStream =
      isSseClientAvailable &&
      isLogged &&
      isDefined(currentUser) &&
      currentUser.onboardingStatus === OnboardingStatus.COMPLETED &&
      isMinimalMetadataReady &&
      !shouldDestroyEventStream &&
      !isNonEmptyString(sseEventStreamId) &&
      isNonEmptyArray(objectMetadataItems);

    const willDestroyEventStream =
      isSseClientAvailable && shouldDestroyEventStream;

    if (willDestroyEventStream) {
      triggerEventStreamDestroy();

      return;
    }

    if (!isLogged) {
      store.set(eventStreamBackoffState.atom, INITIAL_EVENT_STREAM_BACKOFF);
    }

    if (!willCreateEventStream) {
      return;
    }

    const remainingDelayInMs =
      store.get(eventStreamBackoffState.atom).nextCreationAllowedAt -
      Date.now();

    if (remainingDelayInMs <= 0) {
      triggerEventStreamCreation();

      return;
    }

    const timeout = setTimeout(triggerEventStreamCreation, remainingDelayInMs);

    return () => clearTimeout(timeout);
  }, [
    isCreatingSseEventStream,
    triggerEventStreamCreation,
    isLogged,
    currentUser,
    isDestroyingEventStream,
    triggerEventStreamDestroy,
    shouldDestroyEventStream,
    sseEventStreamId,
    objectMetadataItems,
    isMinimalMetadataReady,
    store,
  ]);

  return null;
};
