import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';

type ComposerHarnessProps = {
  isRunning?: boolean;
  isFollowUp?: boolean;
  onSend?: (text: string) => void;
  onStop?: () => void;
  onClose?: () => void;
};

const ComposerHarness = ({
  isRunning = false,
  isFollowUp = false,
  onSend = jest.fn(),
  onStop = jest.fn(),
  onClose = jest.fn(),
}: ComposerHarnessProps) => {
  const [text, setText] = useState('');

  return (
    <I18nProvider i18n={i18n}>
      <SettingsFormAiComposer
        text={text}
        isRunning={isRunning}
        isFollowUp={isFollowUp}
        onTextChange={setText}
        onSend={onSend}
        onStop={onStop}
        onClose={onClose}
      />
    </I18nProvider>
  );
};

const getField = () =>
  screen.getByRole('textbox', { name: 'Ask AI to fill this form' });

describe('SettingsFormAiComposer', () => {
  it('is ready to type as soon as it shows', () => {
    render(<ComposerHarness />);

    expect(getField()).toHaveFocus();
  });

  it('sends on Enter, then clears and stays ready for a follow-up', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();

    render(<ComposerHarness onSend={onSend} />);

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

    await user.keyboard('{Enter}');

    expect(onSend).not.toHaveBeenCalled();
  });

  it('clears the text on the first Escape and closes on the second', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();

    render(<ComposerHarness onClose={onClose} />);

    await user.keyboard('Draft{Escape}');

    expect(getField()).toHaveValue('');
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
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
