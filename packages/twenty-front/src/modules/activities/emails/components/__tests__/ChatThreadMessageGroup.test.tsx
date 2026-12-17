import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { type ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { ChatThreadMessageGroup } from '@/activities/emails/components/ChatThreadMessageGroup';
import { type EmailThreadMessageWithSender } from '@/activities/emails/types/EmailThreadMessageWithSender';
import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';

const Providers = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <ToastProvider>{children}</ToastProvider>
  </I18nProvider>
);

const renderWithProviders = (ui: ReactNode) =>
  render(ui, { wrapper: Providers });

const asAttachments = (
  files: FieldFilesValue[],
): EmailThreadMessageWithSender['attachments'] =>
  files.map((file) => ({ id: `attachment-${file.fileId}`, file: [file] }));

const buildMessage = (
  overrides: Partial<EmailThreadMessageWithSender>,
): EmailThreadMessageWithSender =>
  ({
    id: 'message-id',
    text: 'See you tomorrow',
    receivedAt: null,
    subject: null,
    headerMessageId: 'app:application-id:channel-id:external-id',
    messageThreadId: 'thread-id',
    isDraft: false,
    isEdited: false,
    messageParticipants: [],
    sender: undefined,
    ...overrides,
  }) as EmailThreadMessageWithSender;

describe('ChatThreadMessageGroup', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('renders the text of each message', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [buildMessage({})],
        }}
      />,
    );

    expect(screen.getByText('See you tomorrow')).toBeInTheDocument();
  });

  it('shows the time on every message and the sent receipt on outgoing ones', () => {
    const message = buildMessage({ receivedAt: '2026-11-07T10:07:00.000Z' });
    const { rerender } = renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [message],
        }}
      />,
    );

    expect(screen.getByText(/10:07/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Sent' })).toBeInTheDocument();

    rerender(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [message],
        }}
      />,
    );

    expect(screen.getByText(/10:07/)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Sent' })).not.toBeInTheDocument();
  });

  it('shows one time for messages sent within the same minute', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              id: 'first-message-id',
              text: 'On my way',
              receivedAt: '2026-11-07T10:07:00.000Z',
            }),
            buildMessage({
              id: 'second-message-id',
              text: 'Five minutes',
              receivedAt: '2026-11-07T10:07:30.000Z',
            }),
            buildMessage({
              id: 'third-message-id',
              text: 'Here',
              receivedAt: '2026-11-07T10:12:00.000Z',
            }),
          ],
        }}
      />,
    );

    expect(screen.getAllByRole('time')).toHaveLength(2);
    expect(screen.getAllByRole('img', { name: 'Sent' })).toHaveLength(2);
    expect(
      within(screen.getByText('On my way').closest('div')!).queryByRole('time'),
    ).not.toBeInTheDocument();
  });

  it('marks an edited message next to its time', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              id: 'edited-message-id',
              text: 'See you on Thursday',
              receivedAt: '2026-11-07T10:07:00.000Z',
              isEdited: true,
            }),
            buildMessage({
              id: 'unedited-message-id',
              text: 'Bring the contract',
              receivedAt: '2026-11-07T10:12:00.000Z',
            }),
          ],
        }}
      />,
    );

    expect(screen.getAllByText('Edited')).toHaveLength(1);
    expect(
      within(screen.getByText('See you on Thursday').closest('div')!).getByText(
        'Edited',
      ),
    ).toBeInTheDocument();
  });

  it('keeps the edited mark on a message whose time is shown on the next one', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              id: 'edited-message-id',
              text: 'On my way',
              receivedAt: '2026-11-07T10:07:00.000Z',
              isEdited: true,
            }),
            buildMessage({
              id: 'next-message-id',
              text: 'Five minutes',
              receivedAt: '2026-11-07T10:07:30.000Z',
            }),
          ],
        }}
      />,
    );

    expect(screen.getByText('Edited')).toBeInTheDocument();
    expect(screen.getAllByRole('time')).toHaveLength(1);
    expect(screen.getAllByRole('img', { name: 'Sent' })).toHaveLength(1);
  });

  it('shows the time of a message that only holds files', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: '',
              receivedAt: '2026-11-07T10:07:00.000Z',
              attachments: asAttachments([
                {
                  fileId: 'image-file-id',
                  label: 'photo.png',
                  extension: '.png',
                  url: 'https://files.test/photo.png',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    expect(screen.getByRole('img', { name: 'photo.png' })).toBeInTheDocument();
    expect(screen.getByText(/10:07/)).toBeInTheDocument();
  });

  it('keeps the inline player for videos the preview cannot play', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: '',
              attachments: asAttachments([
                {
                  fileId: 'video-file-id',
                  label: 'clip.webm',
                  extension: '.webm',
                  url: 'https://files.test/clip.webm',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    expect(screen.getByLabelText('clip.webm')).toHaveAttribute(
      'src',
      'https://files.test/clip.webm',
    );
    expect(
      screen.queryByRole('button', { name: 'clip.webm' }),
    ).not.toBeInTheDocument();
  });

  it('shows a single image at full size', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: '',
              attachments: asAttachments([
                {
                  fileId: 'image-file-id',
                  label: 'photo.png',
                  extension: '.png',
                  url: 'https://files.test/photo.png',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    expect(screen.getByRole('img', { name: 'photo.png' })).toHaveAttribute(
      'src',
      'https://files.test/photo.png',
    );
  });

  it('renders images and videos as tiles and keeps the audio player', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: '',
              attachments: asAttachments([
                {
                  fileId: 'image-file-id',
                  label: 'photo.png',
                  extension: '.png',
                  url: 'https://files.test/photo.png',
                },
                {
                  fileId: 'video-file-id',
                  label: 'clip.mp4',
                  extension: '.mp4',
                  url: 'https://files.test/clip.mp4',
                },
                {
                  fileId: 'audio-file-id',
                  label: 'voice-note.m4a',
                  extension: '.m4a',
                  url: 'https://files.test/voice-note.m4a',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'photo.png' }).querySelector('img'),
    ).toHaveAttribute('src', 'https://files.test/photo.png');
    expect(
      screen.getByRole('button', { name: 'clip.mp4' }).querySelector('video'),
    ).toHaveAttribute('src', 'https://files.test/clip.mp4#t=0.1');
    expect(screen.getByLabelText('voice-note.m4a')).toHaveAttribute(
      'src',
      'https://files.test/voice-note.m4a',
    );
  });

  it('renders other attachments as a file chip next to the text', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              attachments: asAttachments([
                {
                  fileId: 'document-file-id',
                  label: 'offer.pdf',
                  extension: '.pdf',
                  url: 'https://files.test/offer.pdf',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    expect(screen.getByText('See you tomorrow')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /offer\.pdf/ }),
    ).toBeInTheDocument();
  });

  it('offers no text to copy for a message that only holds files', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: '',
              attachments: asAttachments([
                {
                  fileId: 'image-file-id',
                  label: 'photo.png',
                  extension: '.png',
                  url: 'https://files.test/photo.png',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    expect(screen.getByRole('img', { name: 'photo.png' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Copy to Clipboard' }),
    ).not.toBeInTheDocument();
  });

  it('shows the sender name above an incoming group', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              sender: {
                id: 'participant-id',
                displayName: 'Jane Doe',
                handle: 'jane',
              } as EmailThreadMessageWithSender['sender'],
            }),
          ],
        }}
      />,
    );

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('falls back to a file chip when the browser cannot play a file', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: '',
              attachments: asAttachments([
                {
                  fileId: 'video-file-id',
                  label: 'clip.wmv',
                  extension: '.wmv',
                  url: 'https://files.test/clip.wmv',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    fireEvent.error(screen.getByLabelText('clip.wmv'));

    expect(
      screen.getByRole('button', { name: /clip\.wmv/ }),
    ).toBeInTheDocument();
  });

  it('plays a file again once it gets a new url after failing', () => {
    const renderVideo = (url: string) => (
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: '',
              attachments: asAttachments([
                {
                  fileId: 'video-file-id',
                  label: 'clip.mp4',
                  extension: '.mp4',
                  url,
                },
              ]),
            }),
          ],
        }}
      />
    );

    const { rerender } = renderWithProviders(
      renderVideo('https://files.test/expired.mp4'),
    );

    const getVideo = () =>
      screen.getByRole('button', { name: 'clip.mp4' }).querySelector('video');

    const expiredVideo = getVideo();

    assertIsDefinedOrThrow(expiredVideo);
    fireEvent.error(expiredVideo);
    rerender(renderVideo('https://files.test/refreshed.mp4'));

    expect(getVideo()).toHaveAttribute(
      'src',
      'https://files.test/refreshed.mp4#t=0.1',
    );
  });

  it('downloads nothing when a file without a url is clicked', async () => {
    const fetchSpy = jest.fn();

    global.fetch = fetchSpy;

    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              attachments: asAttachments([
                {
                  fileId: 'document-file-id',
                  label: 'offer.pdf',
                  extension: '.pdf',
                  url: '',
                },
              ]),
            }),
          ],
        }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /offer\.pdf/ }));

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('keeps the sender of an incoming group whose first body is masked', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
              sender: {
                id: 'participant-id',
                displayName: 'Jane Doe',
                handle: 'jane',
              } as EmailThreadMessageWithSender['sender'],
            }),
          ],
        }}
      />,
    );

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('Not shared')).toBeInTheDocument();
  });

  it('does not render a body masked by metadata visibility', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: true,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
            }),
          ],
        }}
      />,
    );

    expect(screen.getByText('Not shared')).toBeInTheDocument();
    expect(
      screen.queryByText(FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED),
    ).not.toBeInTheDocument();
  });

  it('shows when a message whose body is masked was received', () => {
    renderWithProviders(
      <ChatThreadMessageGroup
        group={{
          id: 'group-id',
          isOutgoing: false,
          isFirstOfDay: false,
          messages: [
            buildMessage({
              text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
              receivedAt: '2026-11-07T10:07:00.000Z',
            }),
          ],
        }}
      />,
    );

    expect(screen.getByText('Not shared')).toBeInTheDocument();
    expect(screen.getByText(/10:07/)).toBeInTheDocument();
  });
});
