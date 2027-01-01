import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';

type ComposerHarnessProps = {
  isRunning?: boolean;
  isFollowUp?: boolean;
  onSend?: () => void;
};

const ComposerHarness = ({
  isRunning = false,
  isFollowUp = false,
  onSend = jest.fn(),
}: ComposerHarnessProps) => {
  const [text, setText] = useState('');

  return (
    <I18nProvider i18n={i18n}>
      <SettingsFormAiComposer
        text={text}
        isExpanded
        isRunning={isRunning}
        isFollowUp={isFollowUp}
        examplePrompt="Every company needs a name"
        unseenReplyPreview={null}
        onTextChange={setText}
        onSend={onSend}
      />
    </I18nProvider>
  );
};

const getField = () =>
  screen.getByRole('textbox', { name: 'Ask AI to fill this form' });

describe('SettingsFormAiComposer', () => {
  it('sends on Enter and keeps the text until there is an answer', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();

    render(<ComposerHarness onSend={onSend} />);

    await user.click(getField());
    await user.keyboard('Make it stricter{Shift>}{Enter}{/Shift}please');

    expect(onSend).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');

    expect(onSend).toHaveBeenCalledTimes(1);
    expect(getField()).toHaveValue('Make it stricter\nplease');
    expect(getField()).toHaveFocus();
  });

  it('sends nothing on Enter when the field is empty', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();

    render(<ComposerHarness onSend={onSend} />);

    await user.click(getField());
    await user.keyboard('{Enter}');

    expect(onSend).not.toHaveBeenCalled();
  });

  it('clears the text on the first Escape and leaves on the second', async () => {
    const user = userEvent.setup();

    render(<ComposerHarness />);

    await user.click(getField());
    await user.keyboard('Draft{Escape}');

    expect(getField()).toHaveValue('');
    expect(getField()).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(getField()).not.toHaveFocus();
  });

  it('suggests an example for the form until there is a reply', () => {
    render(<ComposerHarness />);

    expect(getField()).toHaveAttribute(
      'placeholder',
      'Every company needs a name',
    );
  });

  it('invites a follow-up once there is a reply', () => {
    render(<ComposerHarness isFollowUp />);

    expect(getField()).toHaveAttribute('placeholder', 'Ask a follow-up...');
  });

  it('locks the field while running', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();

    render(<ComposerHarness isRunning onSend={onSend} />);

    await user.click(getField());
    await user.keyboard('More{Enter}');

    expect(getField()).toHaveValue('');
    expect(onSend).not.toHaveBeenCalled();
  });
});
