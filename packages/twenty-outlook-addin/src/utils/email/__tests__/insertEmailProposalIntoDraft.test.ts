import { afterEach, describe, expect, it, vi } from 'vitest';

import { insertEmailProposalIntoDraft } from '../insertEmailProposalIntoDraft';

type Result = { status: string; value?: unknown; error?: Error };

const succeeded = (value?: unknown): Result => ({ status: 'succeeded', value });

const recipients = (current: string[], addResult: Result = succeeded()) => ({
  getAsync: (callback: (result: Result) => void) =>
    callback(
      succeeded(
        current.map((emailAddress) => ({ displayName: '', emailAddress })),
      ),
    ),
  addAsync: vi.fn((_addresses: string[], callback: (result: Result) => void) =>
    callback(addResult),
  ),
});

const openDraft = ({
  subject = '',
  to = [],
  toAddResult,
  bodyType = 'text',
}: {
  subject?: string;
  to?: string[];
  toAddResult?: Result;
  bodyType?: 'text' | 'html';
}) => {
  const draft = {
    itemType: 'message',
    subject: {
      getAsync: (callback: (result: Result) => void) =>
        callback(succeeded(subject)),
      setAsync: vi.fn((_subject: string, callback: (result: Result) => void) =>
        callback(succeeded()),
      ),
    },
    to: recipients(to, toAddResult),
    cc: recipients([]),
    bcc: recipients([]),
    body: {
      getTypeAsync: (callback: (result: Result) => void) =>
        callback(succeeded(bodyType)),
      setSelectedDataAsync: vi.fn(
        (
          _data: string,
          _options: unknown,
          callback: (result: Result) => void,
        ) => callback(succeeded()),
      ),
    },
  };

  vi.stubGlobal('Office', {
    context: { mailbox: { item: draft } },
    MailboxEnums: { ItemType: { Message: 'message' } },
    CoercionType: { Html: 'html', Text: 'text' },
    AsyncResultStatus: { Succeeded: 'succeeded', Failed: 'failed' },
  });

  return draft;
};

const proposal = {
  recipients: { to: 'Ada@acme.com, grace@navy.example' },
  subject: 'Follow-up',
  body: { type: 'text', text: 'Hello' },
};

describe('insertEmailProposalIntoDraft', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fills an empty subject, adds missing recipients and inserts the body as text', async () => {
    const draft = openDraft({ to: ['ada@acme.com'] });

    await insertEmailProposalIntoDraft(proposal);

    expect(draft.subject.setAsync).toHaveBeenCalledWith(
      'Follow-up',
      expect.any(Function),
    );
    expect(draft.to.addAsync).toHaveBeenCalledWith(
      ['grace@navy.example'],
      expect.any(Function),
    );
    expect(draft.body.setSelectedDataAsync).toHaveBeenCalledWith(
      'Hello',
      { coercionType: 'text' },
      expect.any(Function),
    );
  });

  it('inserts the body as HTML into an HTML draft', async () => {
    const draft = openDraft({ bodyType: 'html' });

    await insertEmailProposalIntoDraft(proposal);

    expect(draft.body.setSelectedDataAsync).toHaveBeenCalledWith(
      '<p>Hello</p>',
      { coercionType: 'html' },
      expect.any(Function),
    );
  });

  it('keeps a subject the person already wrote', async () => {
    const draft = openDraft({ subject: 'My own subject' });

    await insertEmailProposalIntoDraft(proposal);

    expect(draft.subject.setAsync).not.toHaveBeenCalled();
  });

  it('leaves the body untouched when adding recipients fails', async () => {
    const draft = openDraft({
      toAddResult: { status: 'failed', error: new Error('Item is busy') },
    });

    await expect(insertEmailProposalIntoDraft(proposal)).rejects.toThrow(
      'Outlook could not read or update this draft (Item is busy).',
    );
    expect(draft.body.setSelectedDataAsync).not.toHaveBeenCalled();
  });
});
