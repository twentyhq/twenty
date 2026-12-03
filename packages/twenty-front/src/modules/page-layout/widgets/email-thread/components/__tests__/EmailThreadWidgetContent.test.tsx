import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { ConnectedAccountProvider } from 'twenty-shared/types';

import { emailComposerDraftFamilyState } from '@/activities/emails/states/emailComposerDraftFamilyState';
import { type EmailThreadMessageWithSender } from '@/activities/emails/types/EmailThreadMessageWithSender';
import { type WidgetCommandMenuItem } from '@/command-menu-item/types/WidgetCommandMenuItem';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { EmailThreadWidgetContent } from '@/page-layout/widgets/email-thread/components/EmailThreadWidgetContent';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const THREAD_ID = 'thread-1';

const LAST_MESSAGE: EmailThreadMessageWithSender = {
  __typename: 'EmailThreadMessage',
  id: 'message-1',
  text: 'Hello',
  receivedAt: null,
  subject: 'Hello',
  headerMessageId: '<message-1@mail>',
  messageThreadId: THREAD_ID,
  messageParticipants: [],
  messageThread: { id: THREAD_ID },
  isDraft: false,
};

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useQuery: () => ({ data: undefined }),
  useMutation: () => [jest.fn(), { loading: false }],
}));

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () => ({ refetchQueries: jest.fn() }),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: jest.fn() }),
}));

jest.mock('@/ui/layout/contexts/useTargetRecord', () => ({
  useTargetRecord: () => ({ id: THREAD_ID }),
}));

jest.mock('@/ui/layout/hooks/useWorkspaceSurface', () => ({
  useWorkspaceSurface: () => ({ type: 'side-panel' }),
}));

jest.mock('@/activities/emails/hooks/useReplyContext', () => ({
  useReplyContext: () => ({
    loading: false,
    to: 'ada@lovelace.com',
    replyAll: { to: 'ada@lovelace.com', cc: 'grace@hopper.com' },
    forward: {
      subject: 'Fwd: Hello',
      body: '---------- Forwarded message ---------',
    },
    subject: 'Re: Hello',
    inReplyTo: 'message-1',
    connectedAccountId: 'account-1',
    connectedAccountProvider: ConnectedAccountProvider.GOOGLE,
    messageChannelHandle: null,
  }),
}));

jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({ openRecordInSidePanel: jest.fn() }),
}));

jest.mock('@/activities/emails/hooks/useUploadEmailImage', () => ({
  useUploadEmailImage: () => ({ uploadEmailImage: jest.fn() }),
}));

jest.mock('@/activities/emails/hooks/useAttachEmailFiles', () => ({
  useAttachEmailFiles: () => ({
    openAttachmentPicker: jest.fn(),
    discardPendingUploads: jest.fn(),
    isUploadingAttachments: false,
  }),
}));

jest.mock(
  '@/activities/emails/recipients/components/EmailRecipientsFields',
  () => ({ EmailRecipientsFields: () => null }),
);

jest.mock(
  '@/page-layout/widgets/email-thread/components/EmailThreadComposerCommandMenuItemsEffect',
  () => ({
    EmailThreadComposerCommandMenuItemsEffect: ({
      commandMenuItems,
    }: {
      commandMenuItems: WidgetCommandMenuItem[];
    }) =>
      commandMenuItems.map((commandMenuItem) => (
        <button
          key={commandMenuItem.id}
          type="button"
          onClick={commandMenuItem.onClick}
        >
          {commandMenuItem.label}
        </button>
      )),
  }),
);

jest.mock('@/activities/emails/components/EmailThreadMessage', () => ({
  EmailThreadMessage: () => null,
}));

jest.mock('@/page-layout/widgets/components/WidgetRelationsHeader', () => ({
  WidgetRelationsHeader: () => null,
}));

jest.mock('@/activities/components/CustomResolverFetchMoreLoader', () => ({
  CustomResolverFetchMoreLoader: () => null,
}));

const DRAFT_KEY = `${mockedWorkspaceMemberData.id}:${THREAD_ID}`;

const renderContent = ({
  withSavedDraft = false,
  withSavedForwardDraft = false,
  lastMessage = LAST_MESSAGE,
} = {}) => {
  const store = createStore();

  store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);

  if (withSavedForwardDraft) {
    store.set(
      emailComposerDraftFamilyState.atomFamily(`${DRAFT_KEY}:forward`),
      {
        recipientsByFieldId: { to: [], cc: [], bcc: [] },
        subject: 'Fwd: Saved',
        body: '',
        files: [],
        pickedSender: null,
        pendingAppSend: null,
      },
    );
  }

  if (withSavedDraft) {
    store.set(
      emailComposerDraftFamilyState.atomFamily(
        `${mockedWorkspaceMemberData.id}:${THREAD_ID}`,
      ),
      {
        recipientsByFieldId: { to: [], cc: [], bcc: [] },
        subject: 'Re: Hello',
        body: '',
        files: [],
        pickedSender: null,
        pendingAppSend: null,
      },
    );
  }

  return render(
    <JotaiProvider store={store}>
      <I18nProvider i18n={i18n}>
        <EmailThreadWidgetContent
          messages={[]}
          lastMessage={lastMessage}
          loading={false}
          onFetchMoreMessages={jest.fn()}
          messageChannelId={null}
        />
      </I18nProvider>
    </JotaiProvider>,
  );
};

const getBody = () =>
  screen
    .getAllByRole('textbox')
    .find((textbox) => textbox.getAttribute('aria-multiline') === 'true');

describe('EmailThreadWidgetContent', () => {
  // jsdom has no Range layout, which the editor needs to scroll a non-empty body into view on focus
  beforeAll(() => {
    Range.prototype.getClientRects = () =>
      ({ length: 0, item: () => null }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => new DOMRect();
  });

  beforeEach(() => {
    sessionStorage.clear();
  });

  it.each(['Reply', 'Reply all', 'Forward'])(
    'focuses the body after clicking %s',
    async (replyLabel) => {
      renderContent();

      await userEvent.click(screen.getByRole('button', { name: replyLabel }));

      await waitFor(() => expect(getBody()).toHaveFocus());
    },
  );

  it('prefills the forwarded subject and body after clicking Forward', async () => {
    renderContent();

    await userEvent.click(screen.getByRole('button', { name: 'Forward' }));

    expect(await screen.findByRole('textbox', { name: 'Subject' })).toHaveValue(
      'Fwd: Hello',
    );
    await waitFor(() =>
      expect(getBody()).toHaveTextContent(
        '---------- Forwarded message ---------',
      ),
    );
    expect(
      screen.getByRole('button', { name: 'Cancel forward' }),
    ).toBeInTheDocument();
  });

  it('ignores the thread draft when forwarding', async () => {
    renderContent({
      lastMessage: { ...LAST_MESSAGE, isDraft: true, subject: 'Re: Draft' },
    });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Cancel reply' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Forward' }));

    expect(await screen.findByRole('textbox', { name: 'Subject' })).toHaveValue(
      'Fwd: Hello',
    );
  });

  it('keeps a saved forward draft out of the reply composer', async () => {
    renderContent({ withSavedForwardDraft: true });

    await userEvent.click(screen.getByRole('button', { name: 'Reply' }));

    expect(await screen.findByRole('textbox', { name: 'Subject' })).toHaveValue(
      'Re: Hello',
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancel reply' }));
    await userEvent.click(screen.getByRole('button', { name: 'Forward' }));

    expect(await screen.findByRole('textbox', { name: 'Subject' })).toHaveValue(
      'Fwd: Saved',
    );
  });

  it('does not focus the body when a saved draft opens the composer', async () => {
    renderContent({ withSavedDraft: true });

    await screen.findByRole('textbox', { name: 'Subject' });
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(getBody()).not.toHaveFocus();
  });
});
