import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TOUCH_DEVICE_MEDIA_QUERY } from 'twenty-ui/utilities';

import { ChatThreadComposer } from '@/activities/emails/components/ChatThreadComposer';

const mockSendAppChannelMessage = jest.fn();
const mockEnqueueToast = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

const getComposerFileInputOrThrow = (container: HTMLElement) => {
  const fileInput = container.querySelector('input[type="file"]');

  if (!(fileInput instanceof HTMLInputElement)) {
    throw new Error('The composer file input is missing');
  }

  return fileInput;
};

describe('ChatThreadComposer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSendAppChannelMessage.mockReset();
    sessionStorage.clear();
  });

  it('retries a failed message with the same idempotency key', async () => {
    mockSendAppChannelMessage
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(undefined);

    const onMessageSent = jest.fn().mockResolvedValue(undefined);

    render(
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="LinkedIn"
          recipientName="Ada"
          isDisconnected={false}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={onMessageSent}
        />
      </I18nProvider>,
    );

    await userEvent.type(screen.getByRole('textbox'), 'Hello{Enter}');
    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(onMessageSent).toHaveBeenCalledTimes(1));

    const [firstCall, secondCall] = mockSendAppChannelMessage.mock.calls;

    expect(firstCall[0].id).toEqual(expect.any(String));
    expect(secondCall[0].id).toBe(firstCall[0].id);
  });

  it('does not send on the Enter that confirms an IME composition', async () => {
    mockSendAppChannelMessage.mockResolvedValue(undefined);

    render(
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="LinkedIn"
          recipientName="Ada"
          isDisconnected={false}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={jest.fn().mockResolvedValue(undefined)}
        />
      </I18nProvider>,
    );

    const textbox = screen.getByRole('textbox');

    await userEvent.type(textbox, 'こんにちは');
    fireEvent.keyDown(textbox, { key: 'Enter', isComposing: true });
    // Safari fires the confirming keydown after compositionend, with keyCode 229
    fireEvent.keyDown(textbox, { key: 'Enter', keyCode: 229 });

    expect(mockSendAppChannelMessage).not.toHaveBeenCalled();
    expect(textbox).toHaveValue('こんにちは');

    await userEvent.type(textbox, '{Enter}');

    await waitFor(() =>
      expect(mockSendAppChannelMessage).toHaveBeenCalledTimes(1),
    );
    expect(mockSendAppChannelMessage.mock.calls[0][0].text).toBe('こんにちは');
  });

  it('keeps the sent message until the thread is refreshed', async () => {
    mockSendAppChannelMessage.mockResolvedValueOnce(undefined);

    let finishRefresh: () => void = () => undefined;
    const onMessageSent = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finishRefresh = resolve;
        }),
    );

    render(
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="LinkedIn"
          recipientName="Ada"
          isDisconnected={false}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={onMessageSent}
        />
      </I18nProvider>,
    );

    await userEvent.type(screen.getByRole('textbox'), 'Hello{Enter}');
    await waitFor(() => expect(onMessageSent).toHaveBeenCalledTimes(1));

    expect(screen.getByText('Hello')).toBeInTheDocument();

    finishRefresh();

    await waitFor(() =>
      expect(screen.queryByText('Hello')).not.toBeInTheDocument(),
    );
  });

  it('sends attached files without text and keeps them on retry', async () => {
    mockSendAppChannelMessage
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(undefined);

    const onMessageSent = jest.fn().mockResolvedValue(undefined);
    const deck = new File(['deck'], 'deck.pdf', { type: 'application/pdf' });

    const { container } = render(
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="LinkedIn"
          recipientName="Ada"
          isDisconnected={false}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={onMessageSent}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();

    const fileInput = getComposerFileInputOrThrow(container);

    await userEvent.upload(fileInput, deck);

    expect(
      screen
        .getByText('deck.pdf')
        .compareDocumentPosition(screen.getByRole('textbox')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(onMessageSent).toHaveBeenCalledTimes(1));

    const [firstCall, secondCall] = mockSendAppChannelMessage.mock.calls;

    expect(firstCall[0].text).toBe('');
    expect(firstCall[0].files).toHaveLength(1);
    expect(firstCall[0].files[0]).toBe(deck);
    expect(secondCall[0].id).toBe(firstCall[0].id);
    expect(secondCall[0].files[0]).toBe(deck);
  });

  it('keeps at most 20 files on a message and warns about the extra ones', async () => {
    const { container } = render(
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="LinkedIn"
          recipientName="Ada"
          isDisconnected={false}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={jest.fn()}
        />
      </I18nProvider>,
    );

    const fileInput = getComposerFileInputOrThrow(container);

    await userEvent.upload(
      fileInput,
      Array.from(
        { length: 21 },
        (_value, index) => new File(['file'], `file-${index}.pdf`),
      ),
    );

    expect(screen.getByText('file-19.pdf')).toBeInTheDocument();
    expect(screen.queryByText('file-20.pdf')).not.toBeInTheDocument();
    expect(mockEnqueueToast).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'error' }),
    );
  });

  it('attaches files pasted into the message box', async () => {
    global.URL.createObjectURL = jest.fn(() => 'blob:screenshot-preview');
    global.URL.revokeObjectURL = jest.fn();

    render(
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="LinkedIn"
          recipientName="Ada"
          isDisconnected={false}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={jest.fn()}
        />
      </I18nProvider>,
    );

    // jsdom has no DataTransfer; a file copied in Finder also exposes its name as text
    const clipboardData = {
      files: [new File(['image'], 'screenshot.png', { type: 'image/png' })],
      types: ['text/plain', 'Files'],
      getData: (format: string) =>
        format === 'text/plain' || format === 'text' ? 'screenshot.png' : '',
    } as unknown as DataTransfer;

    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.paste(clipboardData);

    expect(
      screen.getByRole('button', { name: 'screenshot.png' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
  });

  it('explains why a message failed and only discards the local copy', async () => {
    mockSendAppChannelMessage.mockRejectedValueOnce(
      new Error('LinkedIn rejected the message'),
    );

    render(
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="LinkedIn"
          recipientName="Ada"
          isDisconnected={false}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={jest.fn()}
        />
      </I18nProvider>,
    );

    await userEvent.type(screen.getByRole('textbox'), 'Hello{Enter}');
    await userEvent.hover(await screen.findByText('Sending failed'));

    expect(
      await screen.findByText('LinkedIn rejected the message'),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(screen.queryByText('Hello')).not.toBeInTheDocument();
    expect(mockSendAppChannelMessage).toHaveBeenCalledTimes(1);
  });

  it('keeps the draft and blocks retries while the channel is disconnected', async () => {
    mockSendAppChannelMessage.mockRejectedValueOnce(new Error('Unauthorized'));

    const renderComposer = (isDisconnected: boolean) => (
      <I18nProvider i18n={i18n}>
        <ChatThreadComposer
          channelName="WhatsApp"
          recipientName="Ada"
          isDisconnected={isDisconnected}
          onSendMessage={mockSendAppChannelMessage}
          onMessageSent={jest.fn()}
          draftKey="thread-1"
        />
      </I18nProvider>
    );

    const { rerender } = render(renderComposer(false));

    await userEvent.type(screen.getByRole('textbox'), 'Hello{Enter}');
    await screen.findByText('Sending failed');
    await userEvent.type(screen.getByRole('textbox'), 'Draft reply');

    rerender(renderComposer(true));

    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('textbox')).toHaveValue('Draft reply');
    expect(
      screen.getByPlaceholderText('Reconnect WhatsApp to send messages'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('restores the draft of a thread after the page reloads', async () => {
    const renderComposer = () =>
      render(
        <I18nProvider i18n={i18n}>
          <ChatThreadComposer
            channelName="WhatsApp"
            recipientName="Ada"
            isDisconnected={false}
            onSendMessage={mockSendAppChannelMessage}
            onMessageSent={jest.fn()}
            draftKey="thread-2"
          />
        </I18nProvider>,
      );

    const { unmount } = renderComposer();

    await userEvent.type(screen.getByRole('textbox'), 'Before reconnecting');
    unmount();

    renderComposer();

    expect(screen.getByRole('textbox')).toHaveValue('Before reconnecting');
    expect(
      sessionStorage.getItem(
        'activities/chatThreadComposerDraftFamilyState__thread-2',
      ),
    ).toBe(JSON.stringify('Before reconnecting'));
  });

  it('inserts a new line instead of sending on Enter on a touch device', async () => {
    const originalMatchMedia = window.matchMedia;

    window.matchMedia = (query: string) =>
      Object.assign(new EventTarget(), {
        matches: query === TOUCH_DEVICE_MEDIA_QUERY,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
      });

    try {
      render(
        <I18nProvider i18n={i18n}>
          <ChatThreadComposer
            channelName="LinkedIn"
            recipientName="Ada"
            isDisconnected={false}
            onSendMessage={mockSendAppChannelMessage}
            onMessageSent={jest.fn()}
          />
        </I18nProvider>,
      );

      await userEvent.type(screen.getByRole('textbox'), 'Hello{Enter}Ada');

      expect(screen.getByRole('textbox')).toHaveValue('Hello\nAda');
      expect(mockSendAppChannelMessage).not.toHaveBeenCalled();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
