import { isDefined } from 'twenty-shared/utils';
const listeners = new Set<() => void>();

const notifyListeners = () => {
  for (const listener of listeners) {
    listener();
  }
};

// Outlook keeps one handler per event, so every view shares this single registration
export const subscribeToItemChanged = (listener: () => void) => {
  const mailbox = Office.context?.mailbox;

  if (!isDefined(mailbox)) {
    return () => {};
  }

  if (listeners.size === 0) {
    mailbox.addHandlerAsync(Office.EventType.ItemChanged, notifyListeners);
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      mailbox.removeHandlerAsync(Office.EventType.ItemChanged);
    }
  };
};
