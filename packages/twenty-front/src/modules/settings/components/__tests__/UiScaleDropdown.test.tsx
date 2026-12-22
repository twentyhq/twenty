import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { IconSettings } from 'twenty-ui/icon';

import { UiScaleDropdown } from '@/settings/components/UiScaleDropdown';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const renderUiScaleDropdown = async ({ isDefaultInherited = false } = {}) => {
  await dynamicActivate(SOURCE_LOCALE);

  const onPercentageChange = jest.fn();
  const onSelectDefault = jest.fn();
  const user = userEvent.setup();

  render(
    <I18nProvider i18n={i18n}>
      <JotaiProvider store={createStore()}>
        <UiScaleDropdown
          dropdownId="ui-scale"
          percentage={103}
          shouldPreviewOnPage
          onPercentageChange={onPercentageChange}
          defaultOption={{
            label: 'Workspace default',
            Icon: IconSettings,
            percentage: 110,
            isSelected: isDefaultInherited,
            isInherited: isDefaultInherited,
            onSelect: onSelectDefault,
          }}
        />
      </JotaiProvider>
    </I18nProvider>,
  );

  const trigger = screen.getByRole('button', { name: /Scale/ });

  await user.click(trigger);

  // Base UI hides the thumb until it can measure the track, which jsdom never lays out
  const slider = await screen.findByRole('slider', { hidden: true });

  act(() => slider.focus());

  return {
    slider,
    trigger,
    user,
    onPercentageChange,
    onSelectDefault,
  };
};

describe('UiScaleDropdown', () => {
  it('saves once after a run of arrow keys', async () => {
    const { slider, user, onPercentageChange } = await renderUiScaleDropdown();

    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');

    expect(slider).toHaveAttribute('aria-valuetext', '106%');
    expect(onPercentageChange).not.toHaveBeenCalled();
    await waitFor(() => expect(onPercentageChange).toHaveBeenCalled());
    expect(onPercentageChange.mock.calls).toEqual([[106]]);
  });

  it('shows the percentage in the select before it is saved', async () => {
    const { trigger, user, onPercentageChange } = await renderUiScaleDropdown({
      isDefaultInherited: true,
    });

    expect(trigger).toHaveTextContent('Workspace default');

    await user.keyboard('{ArrowRight}');

    expect(trigger).toHaveTextContent('104%');
    expect(trigger).not.toHaveTextContent('Workspace default');
    expect(onPercentageChange).not.toHaveBeenCalled();
  });

  it('keeps the last arrow key when closed right away', async () => {
    const { user, onPercentageChange } = await renderUiScaleDropdown();

    await user.keyboard('{ArrowLeft}{Escape}');

    expect(onPercentageChange.mock.calls).toEqual([[102]]);
  });

  it('drops a pending percentage when going back to the workspace default', async () => {
    const { user, onPercentageChange, onSelectDefault } =
      await renderUiScaleDropdown();

    await user.keyboard('{ArrowRight}');
    await user.click(
      screen.getByRole('button', { name: /^Workspace default/ }),
    );

    expect(onSelectDefault).toHaveBeenCalledTimes(1);
    expect(onPercentageChange).not.toHaveBeenCalled();
  });
});
