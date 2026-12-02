import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OBJECT_METADATA_ITEMS } from '../../../testing/objectMetadataFixtures';
import { ToolCallApprovalCard } from '../ToolCallApprovalCard';

const api = vi.hoisted(() => ({
  fetchObjectMetadata: vi.fn(),
  fetchProposalTargetRecords: vi.fn(),
}));

vi.mock('../../../utils/metadata/fetchObjectMetadata', () => ({
  fetchObjectMetadata: api.fetchObjectMetadata,
}));
vi.mock('../../../utils/metadata/fetchProposalTargetRecords', () => ({
  fetchProposalTargetRecords: api.fetchProposalTargetRecords,
}));

const deleteProposal: ProposeToolCallToolResult = {
  status: 'pending',
  proposal: {
    toolName: 'delete_records',
    toolLabel: 'Delete records',
    summary: 'Delete the duplicate contacts',
    arguments: {
      objectName: 'person',
      filter: { jobTitle: { eq: 'Duplicate' } },
    },
    template: 'recordDelete',
  },
};

describe('ToolCallApprovalCard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchObjectMetadata.mockResolvedValue(OBJECT_METADATA_ITEMS);
    api.fetchProposalTargetRecords.mockResolvedValue({
      labels: ['Grace Hopper', 'Ada Lovelace'],
      totalCount: 3,
    });
  });

  it('names the records a delete would remove before it is approved', async () => {
    const onApprove = vi.fn();

    render(
      <ToolCallApprovalCard
        result={deleteProposal}
        isAnswerDisabled={false}
        onApprove={onApprove}
        onReject={vi.fn()}
      />,
    );

    expect(
      await screen.findByText('Grace Hopper, Ada Lovelace and 1 more'),
    ).toBeVisible();
    expect(api.fetchProposalTargetRecords).toHaveBeenCalledTimes(1);
    expect(api.fetchProposalTargetRecords).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { type: 'filter', filter: { jobTitle: { eq: 'Duplicate' } } },
      }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it('offers to finish an email proposal in Outlook', async () => {
    const displayNewMessageForm = vi.fn();
    const onReject = vi.fn();

    vi.stubGlobal('Office', {
      context: {
        mailbox: { displayNewMessageForm, item: null },
        requirements: { isSetSupported: () => true },
      },
      MailboxEnums: { ItemType: { Message: 'message' } },
    });

    render(
      <ToolCallApprovalCard
        result={{
          status: 'pending',
          proposal: {
            toolName: 'send_email',
            toolLabel: 'Send email',
            summary: 'Send the follow-up to Ada',
            arguments: {
              recipients: { to: 'ada@acme.com' },
              subject: 'Follow-up',
              body: { type: 'text', text: 'Hello' },
            },
            template: 'email',
          },
        }}
        isAnswerDisabled={false}
        onApprove={vi.fn()}
        onReject={onReject}
      />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Open in Outlook' }),
    );

    expect(onReject).toHaveBeenCalledWith(
      expect.stringContaining('took this email into Outlook'),
    );

    expect(displayNewMessageForm).toHaveBeenCalledWith(
      expect.objectContaining({
        toRecipients: ['ada@acme.com'],
        subject: 'Follow-up',
        htmlBody: '<p>Hello</p>',
      }),
    );
  });

  it('inserts an email proposal into the draft being written', async () => {
    const succeeded = (value?: unknown) => ({ status: 'succeeded', value });
    const recipients = (current: { emailAddress: string }[]) => ({
      getAsync: (callback: (result: unknown) => void) =>
        callback(succeeded(current)),
      addAsync: vi.fn(
        (_addresses: string[], callback: (result: unknown) => void) =>
          callback(succeeded()),
      ),
    });
    const draft = {
      itemType: 'message',
      subject: {
        getAsync: (callback: (result: unknown) => void) =>
          callback(succeeded('')),
        setAsync: vi.fn(
          (_subject: string, callback: (result: unknown) => void) =>
            callback(succeeded()),
        ),
      },
      to: recipients([]),
      cc: recipients([]),
      bcc: recipients([]),
      body: {
        getTypeAsync: (callback: (result: unknown) => void) =>
          callback(succeeded('html')),
        setSelectedDataAsync: vi.fn(
          (
            _data: string,
            _options: unknown,
            callback: (result: unknown) => void,
          ) => callback(succeeded()),
        ),
      },
    };
    const onReject = vi.fn();

    vi.stubGlobal('Office', {
      context: {
        mailbox: { item: draft },
        requirements: { isSetSupported: () => false },
      },
      MailboxEnums: { ItemType: { Message: 'message' } },
      CoercionType: { Html: 'html', Text: 'text' },
      AsyncResultStatus: { Succeeded: 'succeeded', Failed: 'failed' },
    });

    render(
      <ToolCallApprovalCard
        result={{
          status: 'pending',
          proposal: {
            toolName: 'draft_email',
            toolLabel: 'Draft email',
            summary: 'Draft the follow-up to Ada',
            arguments: {
              recipients: { to: 'ada@acme.com' },
              subject: 'Follow-up',
              body: { type: 'text', text: 'Hello' },
            },
            template: 'email',
          },
        }}
        isAnswerDisabled={false}
        onApprove={vi.fn()}
        onReject={onReject}
      />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Insert into my draft' }),
    );

    await waitFor(() =>
      expect(onReject).toHaveBeenCalledWith(
        expect.stringContaining('took this email into Outlook'),
      ),
    );
    expect(draft.body.setSelectedDataAsync).toHaveBeenCalledWith(
      '<p>Hello</p>',
      { coercionType: 'html' },
      expect.any(Function),
    );
    expect(draft.subject.setAsync).toHaveBeenCalledWith(
      'Follow-up',
      expect.any(Function),
    );
    expect(draft.to.addAsync).toHaveBeenCalledWith(
      ['ada@acme.com'],
      expect.any(Function),
    );
    expect(draft.cc.addAsync).not.toHaveBeenCalled();
  });

  it('does not offer Outlook for other proposals', () => {
    render(
      <ToolCallApprovalCard
        result={deleteProposal}
        isAnswerDisabled={false}
        onApprove={vi.fn()}
        onReject={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'Open in Outlook' }),
    ).not.toBeInTheDocument();
  });

  it('says why Outlook could not open the draft and keeps the card pending', async () => {
    const onReject = vi.fn();

    vi.stubGlobal('Office', {
      context: {
        mailbox: {
          displayNewMessageForm: () => {
            throw new Error('The subject is too long.');
          },
          item: null,
        },
        requirements: { isSetSupported: () => true },
      },
      MailboxEnums: { ItemType: { Message: 'message' } },
    });

    render(
      <ToolCallApprovalCard
        result={{
          status: 'pending',
          proposal: {
            toolName: 'draft_email',
            toolLabel: 'Draft email',
            summary: 'Draft the follow-up',
            arguments: {
              recipients: { to: 'ada@acme.com' },
              subject: 'Follow-up',
              body: { type: 'text', text: 'Hello' },
            },
            template: 'email',
          },
        }}
        isAnswerDisabled={false}
        onApprove={vi.fn()}
        onReject={onReject}
      />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Open in Outlook' }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The subject is too long.',
    );
    expect(onReject).not.toHaveBeenCalled();
  });
});
