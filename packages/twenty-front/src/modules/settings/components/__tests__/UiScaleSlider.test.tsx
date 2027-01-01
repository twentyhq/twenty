import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { UiScaleSlider } from '@/settings/components/UiScaleSlider';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const renderUiScaleSlider = async () => {
  await dynamicActivate(SOURCE_LOCALE);

  const onPercentageChange = jest.fn();
  const onReset = jest.fn();
  const user = userEvent.setup();

  const { unmount } = render(
    <I18nProvider i18n={i18n}>
      <JotaiProvider store={createStore()}>
        <UiScaleSlider
          percentage={103}
          shouldPreviewOnPage
          onPercentageChange={onPercentageChange}
          defaultScale={{
            percentage: 110,
            isSelected: false,
            resetLabel: 'Reset to workspace default',
            onReset,
          }}
        />
      </JotaiProvider>
    </I18nProvider>,
  );

  const slider = screen.getByRole('slider', { hidden: true });

  act(() => slider.focus());

  return { slider, user, unmount, onPercentageChange, onReset };
};

describe('UiScaleSlider', () => {
  it('saves once after a run of arrow keys', async () => {
    const { slider, user, onPercentageChange } = await renderUiScaleSlider();

    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');

    expect(slider).toHaveAttribute('aria-valuetext', '106%');
    expect(onPercentageChange).not.toHaveBeenCalled();
    await waitFor(() => expect(onPercentageChange).toHaveBeenCalled());
    expect(onPercentageChange.mock.calls).toEqual([[106]]);
  });

  it('keeps the last arrow key when leaving the page right away', async () => {
    const { user, unmount, onPercentageChange } = await renderUiScaleSlider();

    await user.keyboard('{ArrowLeft}');
    unmount();

    expect(onPercentageChange.mock.calls).toEqual([[102]]);
  });

  it('drops a pending percentage when resetting', async () => {
    const { slider, user, onPercentageChange, onReset } =
      await renderUiScaleSlider();

    await user.keyboard('{ArrowRight}');
    await user.click(
      screen.getByRole('button', { name: 'Reset to workspace default' }),
    );

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onPercentageChange).not.toHaveBeenCalled();
    expect(slider).toHaveFocus();
  });
});
