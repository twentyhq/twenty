import { afterEach, describe, expect, it, vi } from 'vitest';

import { openAuthorizationDialog } from '../openAuthorizationDialog';

type DialogHandler = (event: Record<string, unknown>) => void;

const DIALOG_MESSAGE_RECEIVED = 'dialogMessageReceived';
const DIALOG_EVENT_RECEIVED = 'dialogEventReceived';

// Drives a fake Office dialog: the test fires the events Outlook would send
const stubDialog = ({ openFailureCode }: { openFailureCode?: number } = {}) => {
  const handlers = new Map<string, DialogHandler>();
  const dialog = {
    close: vi.fn(),
    addEventHandler: (eventType: string, handler: DialogHandler) =>
      handlers.set(eventType, handler),
  };

  vi.stubGlobal('Office', {
    context: {
      ui: {
        displayDialogAsync: (
          _url: string,
          _options: unknown,
          callback: (result: Record<string, unknown>) => void,
        ) =>
          callback(
            openFailureCode === undefined
              ? { status: 'succeeded', value: dialog }
              : { status: 'failed', error: { code: openFailureCode } },
          ),
      },
    },
    AsyncResultStatus: { Succeeded: 'succeeded', Failed: 'failed' },
    EventType: {
      DialogMessageReceived: DIALOG_MESSAGE_RECEIVED,
      DialogEventReceived: DIALOG_EVENT_RECEIVED,
    },
  });

  return {
    sendMessage: (event: Record<string, unknown>) =>
      handlers.get(DIALOG_MESSAGE_RECEIVED)?.(event),
    sendDialogEvent: (event: Record<string, unknown>) =>
      handlers.get(DIALOG_EVENT_RECEIVED)?.(event),
  };
};

const url = 'https://localhost:3030/auth-start.html';

describe('openAuthorizationDialog', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks to open Twenty from Outlook without a host', async () => {
    vi.stubGlobal('Office', { context: {} });

    await expect(openAuthorizationDialog(url)).rejects.toThrow(
      'Open Twenty from Outlook to sign in.',
    );
  });

  it('reports a dialog Outlook could not open', async () => {
    stubDialog({ openFailureCode: 12007 });

    await expect(openAuthorizationDialog(url)).rejects.toThrow(
      'Outlook could not open the sign-in window (12007).',
    );
  });

  it('resolves with the response the callback page sends', async () => {
    const dialog = stubDialog();
    const response = openAuthorizationDialog(url);

    dialog.sendMessage({
      message: JSON.stringify({
        code: 'abc',
        state: 'state',
        issuer: 'https://acme.twenty.com',
        error: null,
      }),
    });

    await expect(response).resolves.toEqual({
      code: 'abc',
      state: 'state',
      issuer: 'https://acme.twenty.com',
      error: null,
    });
  });

  it('reports a closed dialog as canceled', async () => {
    const dialog = stubDialog();
    const response = openAuthorizationDialog(url);

    dialog.sendDialogEvent({ error: 12006 });

    await expect(response).rejects.toThrow('Twenty connection was canceled.');
  });

  it('reports a message it cannot read as an unexpected stop', async () => {
    const dialog = stubDialog();
    const response = openAuthorizationDialog(url);

    dialog.sendMessage({ message: 'not json' });

    await expect(response).rejects.toThrow(
      'The sign-in window stopped unexpectedly.',
    );
  });
});
