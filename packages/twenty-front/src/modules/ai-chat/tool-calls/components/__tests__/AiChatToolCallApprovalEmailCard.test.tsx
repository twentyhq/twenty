import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { AiChatToolCallApprovalCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCard';

jest.mock('@/ai-chat/tool-calls/hooks/useRefreshFrontComponents', () => ({
  useRefreshFrontComponents: () => ({ refreshFrontComponents: jest.fn() }),
}));

const answerAiChatToolCall = jest.fn();
jest.mock('@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall', () => ({
  useAnswerAiChatToolCall: () => ({ answerAiChatToolCall }),
}));

jest.mock(
  '@/activities/emails/recipients/hooks/useEmailRecipientsResolution',
  () => ({
    useEmailRecipientsResolution: () => ({
      resolutionByRecipientKey: new Map(),
    }),
  }),
);
jest.mock(
  '@/activities/emails/recipients/hooks/useEmailRecipientSuggestions',
  () => ({
    useEmailRecipientSuggestions: () => ({ suggestions: [], error: undefined }),
  }),
);
jest.mock(
  '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsCard',
  () => ({ AiChatToolCallApprovalArgumentsCard: () => null }),
);
jest.mock(
  '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFrontComponentCard',
  () => ({ AiChatToolCallApprovalFrontComponentCard: () => null }),
);
jest.mock(
  '@/activities/emails/editor/constants/InlineEmailBodyEditorProfile',
  () => ({ INLINE_EMAIL_BODY_EDITOR_PROFILE: {} }),
);

jest.mock(
  '@/advanced-text-editor/components/FormAdvancedTextFieldInput',
  () => ({
    FormAdvancedTextFieldInput: ({
      defaultValue,
      value,
      onChange,
    }: {
      defaultValue?: string;
      value?: string;
      onChange: (value: string) => void;
    }) => (
      <textarea
        aria-label="Email body"
        defaultValue={
          JSON.parse(value ?? defaultValue ?? '').content[0].content[0].text
        }
        onChange={(event) =>
          onChange(
            JSON.stringify({
              type: 'doc',
              attrs: { schemaVersion: 1 },
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: event.target.value }],
                },
              ],
            }),
          )
        }
      />
    ),
  }),
);

const BODY = {
  type: 'doc',
  attrs: { schemaVersion: 1 },
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi Tim' }] }],
};

const EMAIL_ARGUMENTS = {
  recipients: { to: 'tim@apple.dev', cc: '', bcc: '' },
  subject: 'Your renewal',
  body: BODY,
  connectedAccountId: 'connected-account-id',
};

const PROPOSAL: ProposedToolCall = {
  toolName: 'send_email',
  toolLabel: 'Send email',
  summary: 'Follow up on the renewal',
  arguments: EMAIL_ARGUMENTS,
  template: 'email',
  alternativeToolNames: ['draft_email'],
};

const renderCard = (proposal: ProposedToolCall = PROPOSAL) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <ToastProvider>
          <AiChatToolCallApprovalCard toolCallId="call-1" proposal={proposal} />
        </ToastProvider>
      </Provider>
    </I18nProvider>,
  );

describe('AiChatToolCallApprovalCard for an email', () => {
  beforeAll(() => {
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  beforeEach(() => {
    answerAiChatToolCall.mockReset();
  });

  it('sends the email as the person edited it', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockReturnValue(new Promise(() => {}));

    renderCard();

    expect(screen.getByRole('textbox', { name: 'Email body' })).toHaveValue(
      'Hi Tim',
    );

    const subject = screen.getByRole('textbox', { name: 'Subject' });
    await user.clear(subject);
    await user.type(subject, 'Renewal confirmed');
    fireEvent.change(screen.getByRole('textbox', { name: 'Email body' }), {
      target: { value: 'Hi Tim, all set.' },
    });
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(answerAiChatToolCall).toHaveBeenCalledWith({
      toolCallId: 'call-1',
      response: {
        decision: 'approve',
        toolName: 'send_email',
        arguments: {
          ...EMAIL_ARGUMENTS,
          subject: 'Renewal confirmed',
          body: {
            type: 'doc',
            attrs: { schemaVersion: 1 },
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Hi Tim, all set.' }],
              },
            ],
          },
        },
      },
      optimisticToolOutput: undefined,
    });
    expect(screen.getByRole('button', { name: 'Discard' })).toBeDisabled();
  });

  it('saves the email as a draft through the alternative tool', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockResolvedValue(true);

    renderCard();

    await user.click(screen.getByRole('button', { name: 'Save as draft' }));

    expect(answerAiChatToolCall).toHaveBeenCalledWith(
      expect.objectContaining({
        response: {
          decision: 'approve',
          toolName: 'draft_email',
          arguments: EMAIL_ARGUMENTS,
        },
      }),
    );
  });

  it('discards the email', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockResolvedValue(true);

    renderCard();

    await user.click(screen.getByRole('button', { name: 'Discard' }));

    expect(answerAiChatToolCall).toHaveBeenCalledWith(
      expect.objectContaining({ response: { decision: 'reject' } }),
    );
  });

  it('cannot send an email without a recipient', async () => {
    const user = userEvent.setup();

    renderCard();

    await user.click(
      screen.getByRole('button', { name: 'Remove tim@apple.dev' }),
    );

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('only offers to save a draft that was proposed without an alternative', () => {
    renderCard({
      ...PROPOSAL,
      toolName: 'draft_email',
      alternativeToolNames: undefined,
    });

    expect(
      screen.getByRole('button', { name: 'Save as draft' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Send' }),
    ).not.toBeInTheDocument();
  });

  it('only lets the person discard an email the assistant wrote in HTML', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockResolvedValue(true);

    renderCard({
      ...PROPOSAL,
      arguments: {
        ...EMAIL_ARGUMENTS,
        body: {
          type: 'doc',
          attrs: { schemaVersion: 1 },
          content: [{ type: 'htmlDocument', attrs: { html: '<p>Hi Tim</p>' } }],
        },
      },
    });

    expect(screen.getByText("This email can't be sent")).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'Email body' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Save as draft' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Discard' }));

    expect(answerAiChatToolCall).toHaveBeenCalledWith(
      expect.objectContaining({ response: { decision: 'reject' } }),
    );
  });
});
