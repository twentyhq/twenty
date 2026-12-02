import { afterEach, describe, expect, it, vi } from 'vitest';

import { EMAIL_BODY_EXCERPT_MAX_LENGTH } from '../../../constants/EMAIL_BODY_EXCERPT_MAX_LENGTH';
import { readEmailBody } from '../readEmailBody';
import { readOpenEmail } from '../readOpenEmail';

type BodyResult = { status: string; value?: string; error?: Error };

const stubOutlook = ({ item }: { item: Record<string, unknown> | null }) => {
  vi.stubGlobal('Office', {
    context: {
      mailbox: {
        item,
        userProfile: {
          displayName: 'Marie',
          emailAddress: 'marie@acme.com',
        },
      },
    },
    MailboxEnums: { ItemType: { Message: 'message' } },
    CoercionType: { Text: 'text' },
    AsyncResultStatus: { Succeeded: 'succeeded', Failed: 'failed' },
  });
};

const messageItem = (bodyResult: BodyResult) => ({
  itemType: 'message',
  itemId: 'email-1',
  subject: 'Intro',
  from: { displayName: 'Ada Lovelace', emailAddress: 'ada@acme.com' },
  to: [{ displayName: 'Bob', emailAddress: 'bob@navy.example' }],
  cc: [],
  dateTimeCreated: new Date('2026-11-29T12:00:00.000Z'),
  body: {
    getAsync: (_coercionType: string, callback: (result: BodyResult) => void) =>
      callback(bodyResult),
  },
});

// Only the fields these helpers read are stubbed
const asMessage = (bodyResult: BodyResult) =>
  messageItem(bodyResult) as unknown as Office.MessageRead;

describe('readOpenEmail', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns nothing when no email is open', async () => {
    stubOutlook({ item: null });

    expect(await readOpenEmail()).toBeNull();
  });

  it('reads the email and cuts a long body', async () => {
    stubOutlook({
      item: messageItem({
        status: 'succeeded',
        value: `  ${'a'.repeat(EMAIL_BODY_EXCERPT_MAX_LENGTH + 10)}`,
      }),
    });

    const email = await readOpenEmail();

    expect(email).toMatchObject({
      id: 'email-1',
      subject: 'Intro',
      from: { emailAddress: 'ada@acme.com' },
      createdAt: '2026-11-29T12:00:00.000Z',
    });
    expect(email?.bodyExcerpt).toHaveLength(EMAIL_BODY_EXCERPT_MAX_LENGTH);
    expect(email?.isBodyTruncated).toBe(true);
  });

  it('keeps the email without its body when Outlook cannot read it', async () => {
    stubOutlook({
      item: messageItem({ status: 'failed', error: new Error('Busy') }),
    });

    expect(await readOpenEmail()).toMatchObject({
      id: 'email-1',
      bodyExcerpt: null,
    });
  });

  it('reads a draft being written, from the person writing it', async () => {
    const succeeded = (value: unknown) => ({ status: 'succeeded', value });
    const recipients = (value: unknown[]) => ({
      getAsync: (callback: (result: unknown) => void) =>
        callback(succeeded(value)),
    });

    stubOutlook({
      item: {
        itemType: 'message',
        subject: {
          getAsync: (callback: (result: unknown) => void) =>
            callback(succeeded('Catch-up')),
        },
        to: recipients([
          { displayName: 'Dominic', emailAddress: 'dominic@acme.com' },
        ]),
        cc: recipients([]),
        bcc: recipients([]),
        body: {
          getAsync: (
            _coercionType: string,
            callback: (result: BodyResult) => void,
          ) => callback({ status: 'succeeded', value: 'Hi Dominic' }),
        },
      },
    });

    expect(await readOpenEmail()).toMatchObject({
      subject: 'Catch-up',
      from: { emailAddress: 'marie@acme.com' },
      to: [{ emailAddress: 'dominic@acme.com' }],
      bodyExcerpt: 'Hi Dominic',
      isDraft: true,
    });
  });
});

describe('readEmailBody', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolves with the body text', async () => {
    stubOutlook({ item: null });

    await expect(
      readEmailBody(asMessage({ status: 'succeeded', value: 'Hello' })),
    ).resolves.toBe('Hello');
  });

  it('rejects with the reason Outlook gives', async () => {
    stubOutlook({ item: null });

    await expect(
      readEmailBody(
        asMessage({ status: 'failed', error: new Error('Item is busy') }),
      ),
    ).rejects.toThrow('Outlook could not read this email (Item is busy).');
  });
});
