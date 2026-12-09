import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';

import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';

jest.mock('@/ai-chat/components/AiModelTierDropdown', () => ({
  AiModelTierDropdown: () => null,
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>{children}</I18nProvider>
);

const getField = () =>
  screen.getByRole('textbox', { name: 'Ask AI to fill this form' });

describe('SettingsFormAiComposer', () => {
  it('sends on Enter, then clears and leaves the field', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn().mockResolvedValue(undefined);

    render(
      <SettingsFormAiComposer
        isRunning={false}
        onSend={onSend}
        onStop={jest.fn()}
      />,
      { wrapper },
    );

    await user.click(getField());
    await user.keyboard('Make it stricter{Shift>}{Enter}{/Shift}please');

    expect(onSend).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');

    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith('Make it stricter\nplease');
    expect(getField()).toHaveValue('');
    expect(getField()).not.toHaveFocus();
  });

  it('leaves the field on Enter when there is nothing to send', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();

    render(
      <SettingsFormAiComposer
        isRunning={false}
        onSend={onSend}
        onStop={jest.fn()}
      />,
      { wrapper },
    );

    await user.click(getField());
    await user.keyboard('{Enter}');

    expect(onSend).not.toHaveBeenCalled();
    expect(getField()).not.toHaveFocus();
  });

  it('clears the text on the first Escape and leaves on the second', async () => {
    const user = userEvent.setup();

    render(
      <SettingsFormAiComposer
        isRunning={false}
        onSend={jest.fn()}
        onStop={jest.fn()}
      />,
      { wrapper },
    );

    await user.click(getField());
    await user.keyboard('Draft{Escape}');

    expect(getField()).toHaveValue('');
    expect(getField()).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(getField()).not.toHaveFocus();
  });

  it('locks the field while running and stops from the progress button', async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();
    const onStop = jest.fn();

    render(
      <SettingsFormAiComposer isRunning onSend={onSend} onStop={onStop} />,
      { wrapper },
    );

    await user.click(getField());
    await user.keyboard('More{Enter}');

    expect(getField()).toHaveValue('');
    expect(onSend).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Stop response' }));

    expect(onStop).toHaveBeenCalledTimes(1);
  });
});
