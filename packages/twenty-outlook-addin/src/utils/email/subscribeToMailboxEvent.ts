import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

type MailboxEventName = 'ItemChanged' | 'OfficeThemeChanged';

const listenersByEvent = new Map<MailboxEventName, Set<() => void>>();
const registeredEvents = new Set<MailboxEventName>();

const reportHandlerFailure = ({
  eventName,
  result,
}: {
  eventName: MailboxEventName;
  result: Office.AsyncResult<void>;
}) => {
  console.warn(
    doNotTranslate('Outlook refused a mailbox event handler change'),
    eventName,
    result.error,
  );
};

// Outlook keeps one handler per event, so every view shares a single registration per event.
// A refused registration is retried by the next subscriber; until then views keep the email they first read.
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
  listeners.add(listener);

  if (!registeredEvents.has(eventName)) {
    registeredEvents.add(eventName);
    mailbox.addHandlerAsync(
      eventType,
      () => {
        for (const currentListener of listeners) {
          currentListener();
        }
      },
      (result) => {
        if (result.status === Office.AsyncResultStatus.Failed) {
          registeredEvents.delete(eventName);
          reportHandlerFailure({ eventName, result });
        }
      },
    );
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && registeredEvents.has(eventName)) {
      registeredEvents.delete(eventName);
      mailbox.removeHandlerAsync(eventType, (result) => {
        if (result.status === Office.AsyncResultStatus.Failed) {
          reportHandlerFailure({ eventName, result });
        }
      });
    }
  };
};
