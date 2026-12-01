import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

type MailboxEventName = 'ItemChanged' | 'OfficeThemeChanged';

const listenersByEvent = new Map<MailboxEventName, Set<() => void>>();

// Nothing in the pane depends on these events to work, so a refusal is only logged
const reportHandlerFailure = (result: Office.AsyncResult<void>) => {
  if (result.status === Office.AsyncResultStatus.Failed) {
    console.warn(
      doNotTranslate('Outlook refused a mailbox event handler'),
      result.error,
    );
  }
};

// Outlook keeps one handler per event, so every view shares a single registration per event
export const subscribeToMailboxEvent = ({
  eventName,
  listener,
}: {
  eventName: MailboxEventName;
  listener: () => void;
}) => {
  const mailbox = Office.context?.mailbox;

  if (!isDefined(mailbox)) {
    return () => {};
  }

  const eventType = Office.EventType[eventName];
  const listeners = listenersByEvent.get(eventName) ?? new Set<() => void>();

  listenersByEvent.set(eventName, listeners);

  if (listeners.size === 0) {
    mailbox.addHandlerAsync(
      eventType,
      () => {
        for (const currentListener of listeners) {
          currentListener();
        }
      },
      reportHandlerFailure,
    );
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      mailbox.removeHandlerAsync(eventType, reportHandlerFailure);
    }
  };
};
