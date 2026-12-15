import { type InboxSubscriptionEvent } from '@/ai/types/InboxSubscriptionEvent';
import { isDefined } from '@/utils/validation/isDefined';

// one stream runs at a time on a channel, so a stream error ends the turn streaming on it
export const isInboxTurnEndEvent = (event: InboxSubscriptionEvent): boolean =>
  (event.type === 'message-persisted' && isDefined(event.turnId)) ||
  event.type === 'stream-ended' ||
  event.type === 'run-finished' ||
  event.type === 'credits-exhausted' ||
  event.type === 'stream-error';
