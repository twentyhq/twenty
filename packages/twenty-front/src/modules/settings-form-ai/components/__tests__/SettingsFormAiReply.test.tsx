import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';

import { SettingsFormAiReply } from '@/settings-form-ai/components/SettingsFormAiReply';
import { type SettingsFormAiReply as SettingsFormAiReplyType } from '@/settings-form-ai/types/SettingsFormAiReply';

jest.mock('@/ai-chat/message-content/components/LazyMarkdownRenderer', () => ({
  LazyMarkdownRenderer: ({ text }: { text: string }) => <p>{text}</p>,
}));

const renderReply = (reply: Partial<SettingsFormAiReplyType>) =>
  render(
    <I18nProvider i18n={i18n}>
      <SettingsFormAiReply
        reply={{
          runId: 'run-1',
          text: '',
          fieldUpdates: [],
          error: null,
          isStopped: false,
          ...reply,
        }}
      />
    </I18nProvider>,
  );

describe('SettingsFormAiReply', () => {
  it('shows the answer without listing the fields it filled', () => {
    renderReply({
      text: 'The rule now requires a domain name.',
      fieldUpdates: [
        { fieldName: 'expression', label: 'Condition', status: 'APPLIED' },
      ],
    });

    expect(
      screen.getByText('The rule now requires a domain name.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Condition/)).not.toBeInTheDocument();
  });

  it('tells the person which of their edits it kept', () => {
    renderReply({
      text: 'Done.',
      fieldUpdates: [
        {
          fieldName: 'message',
          label: 'Message',
          status: 'REJECTED_EDITED_BY_USER',
        },
      ],
    });

    expect(screen.getByText('Kept your edit to Message')).toBeInTheDocument();
  });

  it('confirms the update when the assistant filled the form without a word', () => {
    renderReply({
      fieldUpdates: [
        { fieldName: 'expression', label: 'Condition', status: 'APPLIED' },
      ],
    });

    expect(screen.getByText('Form updated')).toBeInTheDocument();
  });

  it('says when the form does not accept the value it picked', () => {
    renderReply({
      fieldUpdates: [
        {
          fieldName: 'targetUrl',
          label: 'Endpoint URL',
          status: 'REJECTED_BY_FORM',
        },
      ],
    });

    expect(
      screen.getByText(
        "Couldn't use that value for Endpoint URL, kept the current one",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Form updated')).not.toBeInTheDocument();
  });

  it('says when it could not find the icon it picked', () => {
    renderReply({
      fieldUpdates: [
        { fieldName: 'icon', label: 'Icon', status: 'REJECTED_UNKNOWN_ICON' },
      ],
    });

    expect(
      screen.getByText("Couldn't find that icon, kept the current one"),
    ).toBeInTheDocument();
    expect(screen.queryByText('Form updated')).not.toBeInTheDocument();
  });
});
