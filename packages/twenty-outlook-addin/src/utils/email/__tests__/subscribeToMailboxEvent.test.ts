import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as SubscribeToMailboxEventModule from '../subscribeToMailboxEvent';

type SubscribeToMailboxEvent =
  typeof SubscribeToMailboxEventModule.subscribeToMailboxEvent;

type HandlerResult = { status: string; error?: Error };

const stubMailbox = ({ isRefused = false }: { isRefused?: boolean } = {}) => {
  const handlers = new Map<string, () => void>();
  const mailbox = {
    addHandlerAsync: vi.fn(
      (
        eventType: string,
        handler: () => void,
        callback: (result: HandlerResult) => void,
      ) => {
        if (!isRefused) {
          handlers.set(eventType, handler);
        }

        callback(
          isRefused
            ? { status: 'failed', error: new Error('Refused') }
            : { status: 'succeeded' },
        );
      },
    ),
    removeHandlerAsync: vi.fn((eventType: string) =>
      handlers.delete(eventType),
    ),
  };

  vi.stubGlobal('Office', {
    context: { mailbox },
    EventType: { ItemChanged: 'itemChanged' },
    AsyncResultStatus: { Succeeded: 'succeeded', Failed: 'failed' },
  });

  return {
    mailbox,
    fireItemChanged: () => handlers.get('itemChanged')?.(),
  };
};

describe('subscribeToMailboxEvent', () => {
  let subscribeToMailboxEvent: SubscribeToMailboxEvent;

  // The registrations live at module level, so each test starts from a fresh copy
  beforeEach(async () => {
    vi.resetModules();
    ({ subscribeToMailboxEvent } = await import('../subscribeToMailboxEvent'));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does nothing outside Outlook', () => {
    vi.stubGlobal('Office', { context: {} });

    const unsubscribe = subscribeToMailboxEvent({
      eventName: 'ItemChanged',
      listener: vi.fn(),
    });

    expect(unsubscribe).not.toThrow();
  });

  it('registers once and notifies every listener', () => {
    const { mailbox, fireItemChanged } = stubMailbox();
    const firstListener = vi.fn();
    const secondListener = vi.fn();

    const unsubscribeFirst = subscribeToMailboxEvent({
      eventName: 'ItemChanged',
      listener: firstListener,
    });
    const unsubscribeSecond = subscribeToMailboxEvent({
      eventName: 'ItemChanged',
      listener: secondListener,
    });

    fireItemChanged();

    expect(mailbox.addHandlerAsync).toHaveBeenCalledTimes(1);
    expect(firstListener).toHaveBeenCalledTimes(1);
    expect(secondListener).toHaveBeenCalledTimes(1);

    unsubscribeFirst();
    expect(mailbox.removeHandlerAsync).not.toHaveBeenCalled();

    unsubscribeSecond();
    expect(mailbox.removeHandlerAsync).toHaveBeenCalledTimes(1);
  });

  it('tries again for the next subscriber after a refusal', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const refused = stubMailbox({ isRefused: true });
    const unsubscribeRefused = subscribeToMailboxEvent({
      eventName: 'ItemChanged',
      listener: vi.fn(),
    });

    expect(refused.mailbox.addHandlerAsync).toHaveBeenCalledTimes(1);

    const accepted = stubMailbox();
    const listener = vi.fn();
    const unsubscribe = subscribeToMailboxEvent({
      eventName: 'ItemChanged',
      listener,
    });

    accepted.fireItemChanged();

    expect(accepted.mailbox.addHandlerAsync).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribeRefused();
    unsubscribe();
  });
});
