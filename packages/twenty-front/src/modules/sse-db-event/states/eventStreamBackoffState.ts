import { INITIAL_EVENT_STREAM_BACKOFF } from '@/sse-db-event/constants/InitialEventStreamBackoff';
import { type EventStreamBackoff } from '@/sse-db-event/types/EventStreamBackoff';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const eventStreamBackoffState = createAtomState<EventStreamBackoff>({
  key: 'eventStreamBackoffState',
  defaultValue: INITIAL_EVENT_STREAM_BACKOFF,
});
