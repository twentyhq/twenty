import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

type EventStreamBackoff = {
  consecutiveShortLivedStreamCount: number;
  nextCreationAllowedAt: number;
};

export const eventStreamBackoffState = createAtomState<EventStreamBackoff>({
  key: 'eventStreamBackoffState',
  defaultValue: {
    consecutiveShortLivedStreamCount: 0,
    nextCreationAllowedAt: 0,
  },
});
