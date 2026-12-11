import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';

import { EmailHtmlModeEditor } from '@/activities/emails/editor/components/EmailHtmlModeEditor';
import { type EmailBodyView } from '@/activities/emails/types/EmailBodyView';

jest.mock('twenty-ui/components/code-editor', () => ({
  CodeEditor: () => <div aria-label="HTML code" />,
}));

jest.mock('@/activities/emails/editor/components/EmailHtmlPreview', () => ({
  EmailHtmlPreview: () => <div aria-label="Email preview" />,
}));

const renderEditor = ({
  initialView = 'edit',
  isWideLayout = false,
  readonly = false,
}: {
  initialView?: EmailBodyView;
  isWideLayout?: boolean;
  readonly?: boolean;
}) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <EmailHtmlModeEditor
          html="<p>Hi</p>"
          onHtmlChange={jest.fn()}
          readonly={readonly}
          hasFieldChrome
          minHeight={200}
          initialView={initialView}
          isWideLayout={isWideLayout}
          device="desktop"
          onDeviceChange={jest.fn()}
        />
      </Provider>
    </I18nProvider>,
  );

const openOptionsMenu = () =>
  userEvent
    .setup()
    .click(screen.getByRole('button', { name: 'Email body options' }));

describe('EmailHtmlModeEditor', () => {
  beforeAll(() => {
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  it('offers only code and preview in a narrow editor, with no device choice', async () => {
    renderEditor({ initialView: 'preview' });
    await openOptionsMenu();

    expect(
      screen.getByRole('menuitemradio', { name: 'Code' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitemradio', { name: 'Preview' }),
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.queryByRole('menuitemradio', { name: 'Side by side' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('menuitemradio', { name: 'Mobile' }),
    ).not.toBeInTheDocument();
  });

  it('offers side by side and devices in a wide editor once a preview shows', async () => {
    renderEditor({ initialView: 'split', isWideLayout: true });
    await openOptionsMenu();

    expect(
      screen.getByRole('menuitemradio', { name: 'Side by side' }),
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('menuitemradio', { name: 'Desktop' }),
    ).toHaveAttribute('aria-checked', 'true');
  });

  it('hides the device choice while only the code shows', async () => {
    renderEditor({ isWideLayout: true });
    await openOptionsMenu();

    expect(
      screen.queryByRole('menuitemradio', { name: 'Mobile' }),
    ).not.toBeInTheDocument();
  });

  it('keeps only the device choice when read-only', async () => {
    renderEditor({ readonly: true, isWideLayout: true });
    await openOptionsMenu();

    expect(
      screen.queryByRole('menuitemradio', { name: 'Code' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('menuitemradio', { name: 'Mobile' }),
    ).toBeInTheDocument();
  });
});
