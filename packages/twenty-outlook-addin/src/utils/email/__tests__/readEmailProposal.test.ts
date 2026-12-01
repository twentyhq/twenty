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
});
