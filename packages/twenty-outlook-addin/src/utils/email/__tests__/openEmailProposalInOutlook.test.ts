import { afterEach, describe, expect, it, vi } from 'vitest';

import { type EmailProposal } from '../../../types/EmailProposal';
import { openEmailProposalInOutlook } from '../openEmailProposalInOutlook';

const proposal: EmailProposal = {
  to: ['ada@acme.com'],
  cc: [],
  bcc: [],
  subject: 'Follow-up',
  htmlBody: '<p>Hello</p>',
  inReplyTo: null,
};

const stubOutlook = ({ internetMessageId }: { internetMessageId: string }) => {
  const displayNewMessageForm = vi.fn();
  const displayReplyForm = vi.fn();

  vi.stubGlobal('Office', {
    context: {
      mailbox: {
        displayNewMessageForm,
        item: {
          itemType: 'message',
          subject: 'Intro',
          internetMessageId,
          from: { emailAddress: 'Ada@acme.com' },
          displayReplyForm,
        },
      },
    },
    MailboxEnums: { ItemType: { Message: 'message' } },
  });

  return { displayNewMessageForm, displayReplyForm };
};

describe('openEmailProposalInOutlook', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens a new message with the proposed recipients and text', () => {
    const outlook = stubOutlook({ internetMessageId: '<other@acme.com>' });

    openEmailProposalInOutlook(proposal);

    expect(outlook.displayNewMessageForm).toHaveBeenCalledWith({
      toRecipients: ['ada@acme.com'],
      ccRecipients: [],
      bccRecipients: [],
      subject: 'Follow-up',
      htmlBody: '<p>Hello</p>',
    });
    expect(outlook.displayReplyForm).not.toHaveBeenCalled();
  });

  it('opens a reply when the draft answers the open email', () => {
    const outlook = stubOutlook({ internetMessageId: '<Message-1@acme.com>' });

    openEmailProposalInOutlook({
      ...proposal,
      inReplyTo: 'message-1@acme.com',
    });

    expect(outlook.displayReplyForm).toHaveBeenCalledWith('<p>Hello</p>');
    expect(outlook.displayNewMessageForm).not.toHaveBeenCalled();
  });

  it('opens a new message when the reply changes its recipients', () => {
    const outlook = stubOutlook({ internetMessageId: '<message-1@acme.com>' });

    openEmailProposalInOutlook({
      ...proposal,
      cc: ['grace@acme.com'],
      inReplyTo: 'message-1@acme.com',
    });

    expect(outlook.displayReplyForm).not.toHaveBeenCalled();
    expect(outlook.displayNewMessageForm).toHaveBeenCalledWith(
      expect.objectContaining({ ccRecipients: ['grace@acme.com'] }),
    );
  });
});
