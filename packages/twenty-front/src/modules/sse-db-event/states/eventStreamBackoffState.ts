import { INITIAL_EVENT_STREAM_BACKOFF } from '@/sse-db-event/constants/InitialEventStreamBackoff';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

type EventStreamBackoff = {
  consecutiveShortLivedStreamCount: number;
  nextCreationAllowedAt: number;
};

export const eventStreamBackoffState = createAtomState<EventStreamBackoff>({
  key: 'eventStreamBackoffState',
  defaultValue: INITIAL_EVENT_STREAM_BACKOFF,
});
