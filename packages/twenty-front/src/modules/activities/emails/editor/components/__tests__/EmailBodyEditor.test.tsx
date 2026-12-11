import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { EmailBodyEditor } from '@/activities/emails/editor/components/EmailBodyEditor';
import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';

const compileEmailDocumentHtml = jest.fn();
jest.mock(
  '@/activities/emails/editor/hooks/useCompileEmailDocumentHtml',
  () => ({
    useCompileEmailDocumentHtml: () => ({ compileEmailDocumentHtml }),
  }),
);

jest.mock('@/activities/emails/editor/components/EmailBodyOptionsMenu', () => ({
  EmailBodyOptionsMenu: ({
    onSwitchToHtml,
  }: {
    onSwitchToHtml: () => void;
  }) => <button onClick={onSwitchToHtml}>Switch to HTML…</button>,
}));

jest.mock('@/activities/emails/editor/components/EmailHtmlModeEditor', () => ({
  EmailHtmlModeEditor: ({ html }: { html: string }) => (
    <pre aria-label="HTML code">{html}</pre>
  ),
}));

jest.mock(
  '@/advanced-text-editor/components/FormAdvancedTextFieldInput',
  () => ({
    FormAdvancedTextFieldInput: ({ actions }: { actions?: ReactNode }) => (
      <div>
        <div aria-label="Rich editor" />
        {actions}
      </div>
    ),
  }),
);

const DESIGNED_PROFILE = {
  chrome: 'field',
  variant: 'email',
  minHeight: 120,
  enableFullScreen: false,
  emailSurface: 'designed',
  buildExtensions: () => [],
} satisfies AdvancedTextEditorProfile;

const RICH_BODY = JSON.stringify({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
});

const renderEditor = (onChange: (body: string) => void) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <ToastProvider>
          <EmailBodyEditor
            defaultValue={RICH_BODY}
            onChange={onChange}
            profile={DESIGNED_PROFILE}
          />
        </ToastProvider>
      </Provider>
    </I18nProvider>,
  );

const deferCompiledHtml = () => {
  let resolveHtml: (html: string) => void = () => {};

  compileEmailDocumentHtml.mockReturnValue(
    new Promise<string>((resolve) => {
      resolveHtml = resolve;
    }),
  );

  return (html: string) => act(async () => resolveHtml(html));
};

describe('EmailBodyEditor', () => {
  beforeAll(() => {
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  beforeEach(() => {
    compileEmailDocumentHtml.mockReset();
  });

  it('switches to HTML mode from the email as it renders', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const resolveCompiledHtml = deferCompiledHtml();

    renderEditor(onChange);
    await user.click(screen.getByRole('button', { name: 'Switch to HTML…' }));
    await user.click(screen.getByRole('button', { name: 'Switch to HTML' }));
    await resolveCompiledHtml('<p>Hi</p>');

    expect(compileEmailDocumentHtml).toHaveBeenCalledWith(RICH_BODY);
    expect(screen.getByLabelText('HTML code')).toHaveTextContent('<p>Hi</p>');
    expect(JSON.parse(onChange.mock.lastCall[0])).toEqual(
      expect.objectContaining({
        content: [{ type: 'htmlDocument', attrs: { html: '<p>Hi</p>' } }],
      }),
    );
  });

  it('keeps the rich email when the switch is cancelled while compiling', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const resolveCompiledHtml = deferCompiledHtml();

    renderEditor(onChange);
    await user.click(screen.getByRole('button', { name: 'Switch to HTML…' }));
    await user.click(screen.getByRole('button', { name: 'Switch to HTML' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await resolveCompiledHtml('<p>Hi</p>');

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Rich editor')).toBeInTheDocument();
    expect(screen.queryByLabelText('HTML code')).not.toBeInTheDocument();
  });
});
