import { isDefined } from 'twenty-shared/utils';

import { doNotTranslate } from '../../shared/utils/doNotTranslate';
const listeners = new Set<() => void>();

// Nothing in the pane depends on it to work, but a pinned pane would stop following the open email
const reportHandlerFailure = (result: Office.AsyncResult<void>) => {
  if (result.status === Office.AsyncResultStatus.Failed) {
    console.warn(
      doNotTranslate('Outlook refused the ItemChanged handler'),
      result.error,
    );
  }
};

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
    mailbox.addHandlerAsync(
      Office.EventType.ItemChanged,
      notifyListeners,
      reportHandlerFailure,
    );
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      mailbox.removeHandlerAsync(
        Office.EventType.ItemChanged,
        reportHandlerFailure,
      );
    }
  };
};
