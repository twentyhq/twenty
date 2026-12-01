import { subscribeToMailboxEvent } from './subscribeToMailboxEvent';

export const subscribeToItemChanged = (listener: () => void) =>
  subscribeToMailboxEvent({
    eventName: 'ItemChanged',
    listener,
  });
