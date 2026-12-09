import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';

type ComposerHarnessProps = {
  isRunning?: boolean;
  runningPrompt?: string;
  isFollowUp?: boolean;
  onSend?: (text: string) => void;
  onStop?: () => void;
};

const ComposerHarness = ({
  isRunning = false,
  runningPrompt = '',
  isFollowUp = false,
  onSend = jest.fn(),
  onStop = jest.fn(),
}: ComposerHarnessProps) => {
  const [text, setText] = useState('');

  return (
    <I18nProvider i18n={i18n}>
      <SettingsFormAiComposer
        text={text}
        isExpanded
        isRunning={isRunning}
        isFollowUp={isFollowUp}
        examplePrompt="e.g. Every company needs a name"
        runningPrompt={runningPrompt}
        onTextChange={setText}
        onSend={onSend}
        onStop={onStop}
      />
    </I18nProvider>
  );
};

const getField = () =>
  screen.getByRole('textbox', { name: 'Ask AI to fill this form' });

describe('SettingsFormAiComposer', () => {
  it('sends on Enter, then clears and stays ready for a follow-up', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();

    render(<ComposerHarness onSend={onSend} />);

    await user.click(getField());
    await user.keyboard('Make it stricter{Shift>}{Enter}{/Shift}please');

    expect(onSend).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');

    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith('Make it stricter\nplease');
    expect(getField()).toHaveValue('');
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
      'e.g. Every company needs a name',
    );
  });

  it('keeps the sent request visible while the assistant works', () => {
    render(<ComposerHarness isRunning runningPrompt="Require a domain name" />);

    expect(screen.getByText('Require a domain name')).toBeInTheDocument();
    expect(getField()).toHaveAttribute('placeholder', '');
  });

  it('invites a follow-up once there is a reply', () => {
    render(<ComposerHarness isFollowUp />);

    expect(getField()).toHaveAttribute('placeholder', 'Ask a follow-up...');
  });

  it('locks the field while running and stops from the progress button', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();
    const onStop = jest.fn();

    render(<ComposerHarness isRunning onSend={onSend} onStop={onStop} />);

    await user.click(getField());
    await user.keyboard('More{Enter}');

    expect(getField()).toHaveValue('');
    expect(onSend).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Stop response' }));

    expect(onStop).toHaveBeenCalledTimes(1);
  });
});
