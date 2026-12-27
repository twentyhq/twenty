import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { ConnectedAccountProvider, SettingsPath } from 'twenty-shared/types';

import { myConnectedAccountsState } from '@/accounts/states/myConnectedAccountsState';
import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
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
  isEdited: false,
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

const REPLY_CONTEXT = {
  loading: false,
  to: 'ada@lovelace.com',
  replyAll: { to: 'ada@lovelace.com', cc: 'grace@hopper.com' },
  subject: 'Re: Hello',
  inReplyTo: 'message-1',
  connectedAccountId: 'account-1',
  connectedAccountProvider: ConnectedAccountProvider.GOOGLE,
  messageChannelHandle: null,
};

let mockReplyContext: typeof REPLY_CONTEXT | null = REPLY_CONTEXT;
let mockHasSendPermission = true;
const mockOpenComposeEmailInSidePanel = jest.fn();
const mockNavigateSettings = jest.fn();

jest.mock('@/activities/emails/hooks/useReplyContext', () => ({
  useReplyContext: () => mockReplyContext,
}));

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => mockHasSendPermission,
}));

jest.mock('@/side-panel/hooks/useOpenComposeEmailInSidePanel', () => ({
  useOpenComposeEmailInSidePanel: () => ({
    openComposeEmailInSidePanel: mockOpenComposeEmailInSidePanel,
  }),
}));

jest.mock('~/hooks/useNavigateSettings', () => ({
  useNavigateSettings: () => mockNavigateSettings,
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

type MyConnectedAccount = Omit<
  ConnectedAccount,
  'messageChannels' | 'calendarChannels'
>;

const SENDING_ACCOUNT: MyConnectedAccount = {
  id: 'account-1',
  handle: 'tim@apple.dev',
  provider: ConnectedAccountProvider.GOOGLE,
  authFailedAt: null,
  authFailedReason: null,
  archivedAt: null,
  scopes: null,
  handleAliases: null,
  lastSignedInAt: null,
  userWorkspaceId: 'user-workspace-id',
  connectionProviderId: null,
  applicationId: null,
  name: null,
  scope: 'USER',
  lastCredentialsRefreshedAt: null,
  connectionParameters: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  __typename: 'ConnectedAccount',
};

const renderContent = ({
  withSavedDraft = false,
  messages = [],
  connectedAccounts = [SENDING_ACCOUNT],
}: {
  withSavedDraft?: boolean;
  messages?: EmailThreadMessageWithSender[];
  connectedAccounts?: MyConnectedAccount[];
} = {}) => {
  const store = createStore();

  store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
  store.set(myConnectedAccountsState.atom, connectedAccounts);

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
          messages={messages}
          lastMessage={messages.at(-1) ?? LAST_MESSAGE}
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
  beforeEach(() => {
    sessionStorage.clear();
    jest.clearAllMocks();
    mockReplyContext = REPLY_CONTEXT;
    mockHasSendPermission = true;
  });

  it.each(['Reply', 'Reply all'])(
    'focuses the body after clicking %s',
    async (replyLabel) => {
      renderContent();

      await userEvent.click(screen.getByRole('button', { name: replyLabel }));

      await waitFor(() => expect(getBody()).toHaveFocus());
    },
  );

  it('does not focus the body when a saved draft opens the composer', async () => {
    renderContent({ withSavedDraft: true });

    await screen.findByRole('textbox', { name: 'Subject' });
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(getBody()).not.toHaveFocus();
  });

  it('opens a forward of the last sent message in the side panel', async () => {
    renderContent({ messages: [LAST_MESSAGE] });

    await userEvent.click(screen.getByRole('button', { name: 'Forward' }));

    expect(mockOpenComposeEmailInSidePanel).toHaveBeenCalledWith(
      expect.objectContaining({
        connectedAccountId: 'account-1',
        defaultSubject: 'Fwd: Hello',
        defaultBody: expect.stringContaining(
          '---------- Forwarded message ---------',
        ),
        pageTitle: 'Forward',
      }),
    );
  });

  it('offers Forward on a thread the viewer cannot reply to', async () => {
    mockReplyContext = null;
    renderContent({ messages: [LAST_MESSAGE] });

    expect(
      screen.queryByRole('button', { name: 'Reply' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Forward' }));

    expect(mockOpenComposeEmailInSidePanel).toHaveBeenCalledWith(
      expect.objectContaining({ connectedAccountId: 'account-1' }),
    );
  });

  it('asks to connect a mailbox when none can send', async () => {
    renderContent({ messages: [LAST_MESSAGE], connectedAccounts: [] });

    await userEvent.click(screen.getByRole('button', { name: 'Forward' }));

    expect(mockOpenComposeEmailInSidePanel).not.toHaveBeenCalled();
    expect(mockNavigateSettings).toHaveBeenCalledWith(
      SettingsPath.AppPreferencesNewAccount,
    );
  });

  it('hides Forward without the send email permission', () => {
    mockHasSendPermission = false;
    renderContent({ messages: [LAST_MESSAGE] });

    expect(
      screen.queryByRole('button', { name: 'Forward' }),
    ).not.toBeInTheDocument();
  });

  it('hides Forward when the message body is not shared', () => {
    renderContent({
      messages: [
        {
          ...LAST_MESSAGE,
          text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
        },
      ],
    });

    expect(
      screen.queryByRole('button', { name: 'Forward' }),
    ).not.toBeInTheDocument();
  });
});
