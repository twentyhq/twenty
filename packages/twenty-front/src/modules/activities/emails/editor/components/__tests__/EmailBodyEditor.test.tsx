import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { type Editor } from '@tiptap/core';
import { useEffect } from 'react';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { EmailBodyEditor } from '@/activities/emails/editor/components/EmailBodyEditor';
import { type ActiveEmailEditor } from '@/activities/emails/types/ActiveEmailEditor';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';

const compileEmailDocumentHtmlOrThrow = jest.fn();
jest.mock(
  '@/activities/emails/editor/hooks/useCompileEmailDocumentHtml',
  () => ({
    useCompileEmailDocumentHtml: () => ({ compileEmailDocumentHtmlOrThrow }),
  }),
);

jest.mock('twenty-ui/components/code-editor', () => ({
  CodeEditor: ({ value }: { value: string }) => (
    <pre aria-label="HTML code">{value}</pre>
  ),
}));

jest.mock('@/activities/emails/editor/components/EmailDocumentPreview', () => ({
  EmailDocumentPreview: ({ device }: { device: string }) => (
    <div aria-label="Email preview">{device}</div>
  ),
}));

jest.mock(
  '@/advanced-text-editor/components/FormAdvancedTextFieldInput',
  () => ({
    FormAdvancedTextFieldInput: ({
      onEditorReady,
      VariablePicker,
    }: {
      onEditorReady?: (editor: Editor) => void;
      VariablePicker?: VariablePickerComponent;
    }) => {
      useEffect(() => onEditorReady?.({} as Editor), [onEditorReady]);

      return (
        <div aria-label="Rich editor">
          {VariablePicker && (
            <VariablePicker instanceId="rich" onVariableSelect={jest.fn()} />
          )}
        </div>
      );
    },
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

const VariablePicker: VariablePickerComponent = () => (
  <button type="button">Insert variable</button>
);

const RICH_BODY = JSON.stringify({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
});

const HTML_BODY = JSON.stringify({
  type: 'doc',
  content: [{ type: 'htmlDocument', attrs: { html: '<p>Hi</p>' } }],
});

const renderEditor = ({
  defaultValue = RICH_BODY,
  readonly = false,
  onChange = jest.fn(),
  onActiveEditorChange,
  previewDevice,
  withVariablePicker = false,
}: {
  defaultValue?: string;
  readonly?: boolean;
  onChange?: (body: string) => void;
  onActiveEditorChange?: (activeEditor: ActiveEmailEditor | null) => void;
  previewDevice?: EmailPreviewDevice | null;
  withVariablePicker?: boolean;
} = {}) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <ToastProvider>
          <EmailBodyEditor
            defaultValue={defaultValue}
            readonly={readonly}
            onChange={onChange}
            profile={DESIGNED_PROFILE}
            onActiveEditorChange={onActiveEditorChange}
            previewDevice={previewDevice}
            VariablePicker={withVariablePicker ? VariablePicker : undefined}
          />
        </ToastProvider>
      </Provider>
    </I18nProvider>,
  );

const openOptionsMenu = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Email body options' }));

const deferCompiledHtml = () => {
  let resolveHtml: (html: string) => void = () => {};

  compileEmailDocumentHtmlOrThrow.mockReturnValue(
    new Promise<string>((resolve) => {
      resolveHtml = resolve;
    }),
  );

  return (html: string) => act(async () => resolveHtml(html));
};

const WIDE_CONTENT_RECT: DOMRectReadOnly = {
  x: 0,
  y: 0,
  top: 0,
  left: 0,
  width: 1000,
  height: 600,
  right: 1000,
  bottom: 600,
  toJSON: () => ({}),
};

class WideResizeObserver implements ResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}

  observe(target: Element) {
    this.callback(
      [
        {
          target,
          contentRect: WIDE_CONTENT_RECT,
          borderBoxSize: [],
          contentBoxSize: [],
          devicePixelContentBoxSize: [],
        },
      ],
      this,
    );
  }

  unobserve() {}

  disconnect() {}
}

describe('EmailBodyEditor', () => {
  beforeEach(() => {
    compileEmailDocumentHtmlOrThrow.mockReset();
  });

  it('switches to HTML mode from the email as it renders', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const resolveCompiledHtml = deferCompiledHtml();

    renderEditor({ onChange });
    await openOptionsMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'Switch to HTML' }));
    await user.click(screen.getByRole('button', { name: 'Switch to HTML' }));
    await resolveCompiledHtml('<p>Hi</p>');

    expect(compileEmailDocumentHtmlOrThrow).toHaveBeenCalledWith(RICH_BODY);
    expect(screen.getByLabelText('HTML code')).toHaveTextContent('<p>Hi</p>');
    expect(JSON.parse(onChange.mock.lastCall[0])).toEqual(
      expect.objectContaining({
        content: [{ type: 'htmlDocument', attrs: { html: '<p>Hi</p>' } }],
      }),
    );
  });

  it('offers edit and preview, but no side by side or device, in a narrow editor', async () => {
    const user = userEvent.setup();

    renderEditor();
    await openOptionsMenu(user);

    expect(screen.getByRole('menuitemradio', { name: 'Edit' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(
      screen.queryByRole('menuitemradio', { name: 'Side by side' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('menuitemradio', { name: 'Preview' }));

    expect(screen.getByLabelText('Rich editor')).toBeInTheDocument();
    expect(screen.getByLabelText('Email preview')).toHaveTextContent('desktop');
  });

  it('keeps the HTML code mounted while previewing it', async () => {
    const user = userEvent.setup();

    renderEditor({ defaultValue: HTML_BODY });
    await openOptionsMenu(user);
    await user.click(screen.getByRole('menuitemradio', { name: 'Preview' }));

    expect(screen.getByLabelText('HTML code')).toBeInTheDocument();
    expect(screen.getByLabelText('Email preview')).toBeVisible();
  });

  it('gives its host the HTML to insert into', () => {
    const onActiveEditorChange = jest.fn();

    renderEditor({ defaultValue: HTML_BODY, onActiveEditorChange });

    expect(onActiveEditorChange.mock.lastCall[0]).toEqual(
      expect.objectContaining({ mode: 'html', html: '<p>Hi</p>' }),
    );
  });

  it('shows only the preview of a read-only HTML email', () => {
    renderEditor({ defaultValue: HTML_BODY, readonly: true });

    expect(screen.queryByLabelText('HTML code')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Email preview')).toBeInTheDocument();
  });

  it('previews a rich email side by side and at phone width in a wide editor', async () => {
    const user = userEvent.setup();
    const originalResizeObserver = globalThis.ResizeObserver;

    globalThis.ResizeObserver = WideResizeObserver;

    try {
      renderEditor();

      expect(screen.queryByLabelText('Email preview')).not.toBeInTheDocument();

      await openOptionsMenu(user);
      expect(
        screen.queryByRole('menuitemradio', { name: 'Mobile' }),
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole('menuitemradio', { name: 'Side by side' }),
      );
      expect(screen.getByLabelText('Rich editor')).toBeVisible();
      expect(screen.getByLabelText('Email preview')).toHaveTextContent(
        'desktop',
      );

      await openOptionsMenu(user);
      await user.click(screen.getByRole('menuitemradio', { name: 'Mobile' }));
      expect(screen.getByLabelText('Email preview')).toHaveTextContent(
        'mobile',
      );
    } finally {
      globalThis.ResizeObserver = originalResizeObserver;
    }
  });

  it('leaves view and mode to a host that receives the active editor', async () => {
    const user = userEvent.setup();
    const onActiveEditorChange = jest.fn();
    const resolveCompiledHtml = deferCompiledHtml();
    const originalResizeObserver = globalThis.ResizeObserver;

    globalThis.ResizeObserver = WideResizeObserver;

    try {
      renderEditor({ onActiveEditorChange });

      expect(
        screen.queryByRole('button', { name: 'Email body options' }),
      ).not.toBeInTheDocument();

      const activeEditor: ActiveEmailEditor =
        onActiveEditorChange.mock.lastCall[0];

      expect(activeEditor.mode).toBe('rich');
      act(() => {
        if (activeEditor.mode === 'rich') {
          activeEditor.switchToHtml?.();
        }
      });
      await user.click(screen.getByRole('button', { name: 'Switch to HTML' }));
      await resolveCompiledHtml('<p>Hi</p>');

      expect(screen.getByLabelText('HTML code')).toHaveTextContent('<p>Hi</p>');
    } finally {
      globalThis.ResizeObserver = originalResizeObserver;
    }
  });

  it('offers a host variable picker on the HTML code only', () => {
    const { unmount } = renderEditor({
      onActiveEditorChange: jest.fn(),
      withVariablePicker: true,
    });

    expect(
      screen.queryByRole('button', { name: 'Insert variable' }),
    ).not.toBeInTheDocument();
    unmount();

    renderEditor({
      defaultValue: HTML_BODY,
      onActiveEditorChange: jest.fn(),
      withVariablePicker: true,
    });

    expect(
      screen.getByRole('button', { name: 'Insert variable' }),
    ).toBeInTheDocument();
  });

  it('hides the variable picker while its host shows the preview', () => {
    renderEditor({
      defaultValue: HTML_BODY,
      onActiveEditorChange: jest.fn(),
      previewDevice: 'desktop',
      withVariablePicker: true,
    });

    expect(
      screen.queryByRole('button', { name: 'Insert variable' }),
    ).not.toBeInTheDocument();
  });

  it('shows the preview its host asks for', () => {
    renderEditor({ onActiveEditorChange: jest.fn(), previewDevice: 'mobile' });

    expect(screen.getByLabelText('Email preview')).toHaveTextContent('mobile');
  });

  it('keeps the rich email when the switch is cancelled while compiling', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const resolveCompiledHtml = deferCompiledHtml();

    renderEditor({ onChange });
    await openOptionsMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'Switch to HTML' }));
    await user.click(screen.getByRole('button', { name: 'Switch to HTML' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await resolveCompiledHtml('<p>Hi</p>');

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Rich editor')).toBeInTheDocument();
    expect(screen.queryByLabelText('HTML code')).not.toBeInTheDocument();
  });
});
