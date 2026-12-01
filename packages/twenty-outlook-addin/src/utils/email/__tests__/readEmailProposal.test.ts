import { describe, expect, it } from 'vitest';

import { readEmailProposal } from '../readEmailProposal';

describe('readEmailProposal', () => {
  it('reads recipients, subject, body and the replied email', () => {
    expect(
      readEmailProposal({
        recipients: {
          to: 'Ada Lovelace <ada@acme.com>, bob@navy.example',
          cc: '',
        },
        subject: 'Follow-up',
        body: { type: 'text', text: 'Hello' },
        inReplyTo: '<message-1@acme.com>',
      }),
    ).toEqual({
      to: ['ada@acme.com', 'bob@navy.example'],
      cc: [],
      bcc: [],
      subject: 'Follow-up',
      htmlBody: '<p>Hello</p>',
      inReplyTo: '<message-1@acme.com>',
    });
  });

  it('reads multi-line recipients, keeps unreadable ones and fills gaps', () => {
    expect(
      readEmailProposal({
        recipients: {
          to: 'ada@acme.com\nbob@navy.example',
          bcc: 'grace@acme.com, not an address',
        },
        subject: 42,
        body: { type: 'html', html: '<p>Hi</p>' },
        inReplyTo: '',
      }),
    ).toEqual({
      to: ['ada@acme.com', 'bob@navy.example'],
      cc: [],
      bcc: ['grace@acme.com', 'not an address'],
      subject: '',
      htmlBody: '<p>Hi</p>',
      inReplyTo: null,
    });
  });
});
