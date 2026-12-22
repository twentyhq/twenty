import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { ConnectedAccountProvider } from 'twenty-shared/types';

import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { DraftEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/draft-email-tool';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { SendEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/send-email-tool';
import { type EmailToolInput } from 'src/engine/core-modules/tool/tools/email-tool/types/email-tool-input.type';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { getWorkspaceScopedRepositoryToken } from 'src/engine/twenty-orm/workspace-scoped-repository/get-workspace-scoped-repository-token.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { MessagingMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/services/messaging-message-outbound.service';
import { SendEmailService } from 'src/modules/messaging/message-outbound-manager/services/send-email.service';

jest.mock(
  'src/engine/core-modules/email/utils/compile-outbound-email-content.util',
  () => ({
    compileOutboundEmailContent: jest
      .fn()
      .mockResolvedValue({ html: '<p>body</p>', plainText: 'body' }),
  }),
);

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const OTHER_WORKSPACE_ID = '20202020-0000-4000-8000-000000000002';

const CALLER_USER_WORKSPACE_ID = '20202020-0000-4000-8000-0000000000a1';
const COLLEAGUE_USER_WORKSPACE_ID = '20202020-0000-4000-8000-0000000000a2';

const OWN_ACCOUNT_ID = '20202020-0000-4000-8000-0000000000b1';
const COLLEAGUE_ACCOUNT_ID = '20202020-0000-4000-8000-0000000000b2';
const SHARED_ACCOUNT_ID = '20202020-0000-4000-8000-0000000000b3';
const OTHER_WORKSPACE_ACCOUNT_ID = '20202020-0000-4000-8000-0000000000b4';

type SeededConnectedAccount = Pick<
  ConnectedAccountEntity,
  'id' | 'workspaceId' | 'userWorkspaceId' | 'scope' | 'handle' | 'provider'
> & {
  scopes: string[];
  archivedAt: null;
  messageChannels: { id: string; handle: string }[];
};

const buildConnectedAccount = ({
  id,
  handle,
  ...ownership
}: Pick<
  SeededConnectedAccount,
  'id' | 'handle' | 'workspaceId' | 'userWorkspaceId' | 'scope'
>): SeededConnectedAccount => ({
  id,
  handle,
  ...ownership,
  provider: ConnectedAccountProvider.GOOGLE,
  scopes: ['https://www.googleapis.com/auth/gmail.compose'],
  archivedAt: null,
  messageChannels: [{ id: `${id}-channel`, handle }],
});

// The colleague's private mailbox comes first, as the oldest one of the workspace
const CONNECTED_ACCOUNTS: SeededConnectedAccount[] = [
  buildConnectedAccount({
    id: COLLEAGUE_ACCOUNT_ID,
    handle: 'colleague@example.com',
    workspaceId: WORKSPACE_ID,
    userWorkspaceId: COLLEAGUE_USER_WORKSPACE_ID,
    scope: 'USER',
  }),
  buildConnectedAccount({
    id: OWN_ACCOUNT_ID,
    handle: 'caller@example.com',
    workspaceId: WORKSPACE_ID,
    userWorkspaceId: CALLER_USER_WORKSPACE_ID,
    scope: 'USER',
  }),
  buildConnectedAccount({
    id: SHARED_ACCOUNT_ID,
    handle: 'support@example.com',
    workspaceId: WORKSPACE_ID,
    userWorkspaceId: COLLEAGUE_USER_WORKSPACE_ID,
    scope: 'WORKSPACE',
  }),
  buildConnectedAccount({
    id: OTHER_WORKSPACE_ACCOUNT_ID,
    handle: 'stranger@example.com',
    workspaceId: OTHER_WORKSPACE_ID,
    userWorkspaceId: '20202020-0000-4000-8000-0000000000a3',
    scope: 'WORKSPACE',
  }),
];

const baseInput: EmailToolInput = {
  recipients: { to: 'customer@example.com', cc: '', bcc: '' },
  subject: 'Subject',
  body: { type: 'text', text: 'body' },
  files: [],
};

const callerContext = {
  workspaceId: WORKSPACE_ID,
  userWorkspaceId: CALLER_USER_WORKSPACE_ID,
};

const callerWithoutUserWorkspaceContext = { workspaceId: WORKSPACE_ID };

describe('Email tools connected account authorization', () => {
  let sendEmailTool: SendEmailTool;
  let draftEmailTool: DraftEmailTool;
  let connectedAccounts: SeededConnectedAccount[];
  let mockSendComposedEmail: jest.Mock;
  let mockCreateDraft: jest.Mock;
  let mockExecuteInWorkspaceContext: jest.Mock;

  beforeEach(async () => {
    connectedAccounts = [...CONNECTED_ACCOUNTS];
    mockSendComposedEmail = jest.fn().mockResolvedValue({});
    mockCreateDraft = jest.fn();
    mockExecuteInWorkspaceContext = jest.fn((callback) => callback());

    const connectedAccountRepository = {
      findOne: jest.fn(
        async ({ where }: { where: { id: string; workspaceId: string } }) =>
          connectedAccounts.find(
            (connectedAccount) =>
              connectedAccount.id === where.id &&
              connectedAccount.workspaceId === where.workspaceId,
          ) ?? null,
      ),
      find: jest.fn(async ({ where }: { where: { workspaceId: string } }) =>
        connectedAccounts.filter(
          (connectedAccount) =>
            connectedAccount.workspaceId === where.workspaceId,
        ),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SendEmailTool,
        DraftEmailTool,
        EmailComposerService,
        ConnectedAccountMetadataService,
        {
          provide: getRepositoryToken(ConnectedAccountEntity),
          useValue: connectedAccountRepository,
        },
        {
          provide: getWorkspaceScopedRepositoryToken(FileEntity),
          useValue: {},
        },
        {
          provide: WorkspaceOrmManager,
          useValue: {
            executeInWorkspaceContext: mockExecuteInWorkspaceContext,
          },
        },
        {
          provide: SendEmailService,
          useValue: {
            sendComposedEmail: mockSendComposedEmail,
            persistSentMessage: jest.fn(),
          },
        },
        {
          provide: MessagingMessageOutboundService,
          useValue: { createDraft: mockCreateDraft },
        },
        {
          provide: I18nService,
          useValue: {
            getI18nInstance: () => ({
              _: (descriptor: { message?: string }) => descriptor.message,
            }),
          },
        },
      ],
    })
      .useMocker(() => ({}))
      .compile();

    sendEmailTool = module.get(SendEmailTool);
    draftEmailTool = module.get(DraftEmailTool);
  });

  const expectNothingSentOrDrafted = () => {
    expect(mockSendComposedEmail).not.toHaveBeenCalled();
    expect(mockCreateDraft).not.toHaveBeenCalled();
  };

  describe('called by a workspace member', () => {
    it('sends from their own connected account', async () => {
      const result = await sendEmailTool.execute(
        { ...baseInput, connectedAccountId: OWN_ACCOUNT_ID },
        callerContext,
      );

      expect(result.success).toBe(true);
      expect(mockSendComposedEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          connectedAccount: expect.objectContaining({ id: OWN_ACCOUNT_ID }),
        }),
      );
    });

    it('drafts in their own connected account', async () => {
      const result = await draftEmailTool.execute(
        { ...baseInput, connectedAccountId: OWN_ACCOUNT_ID },
        callerContext,
      );

      expect(result.success).toBe(true);
      expect(mockCreateDraft).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ id: OWN_ACCOUNT_ID }),
      );
    });

    it('sends from an account shared with the whole workspace', async () => {
      const result = await sendEmailTool.execute(
        { ...baseInput, connectedAccountId: SHARED_ACCOUNT_ID },
        callerContext,
      );

      expect(result.success).toBe(true);
      expect(mockSendComposedEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          connectedAccount: expect.objectContaining({ id: SHARED_ACCOUNT_ID }),
        }),
      );
    });

    it.each([
      ['send', () => sendEmailTool],
      ['draft', () => draftEmailTool],
    ])(
      'refuses to %s from the private account of another member, before any system-context read',
      async (_operation, getTool) => {
        const result = await getTool().execute(
          { ...baseInput, connectedAccountId: COLLEAGUE_ACCOUNT_ID },
          callerContext,
        );

        expect(result.success).toBe(false);
        expect(result.error).toContain(
          `Connected account ${COLLEAGUE_ACCOUNT_ID} is not usable by user workspace ${CALLER_USER_WORKSPACE_ID}`,
        );
        expect(mockExecuteInWorkspaceContext).not.toHaveBeenCalled();
        expectNothingSentOrDrafted();
      },
    );

    it.each([
      ['send', () => sendEmailTool],
      ['draft', () => draftEmailTool],
    ])(
      'refuses to %s from a connected account of another workspace',
      async (_operation, getTool) => {
        const result = await getTool().execute(
          { ...baseInput, connectedAccountId: OTHER_WORKSPACE_ACCOUNT_ID },
          callerContext,
        );

        expect(result.success).toBe(false);
        expect(result.error).toContain('not found');
        expect(mockExecuteInWorkspaceContext).not.toHaveBeenCalled();
        expectNothingSentOrDrafted();
      },
    );

    it('falls back to their own account rather than the first of the workspace', async () => {
      const result = await sendEmailTool.execute(baseInput, callerContext);

      expect(result.success).toBe(true);
      expect(mockSendComposedEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          connectedAccount: expect.objectContaining({ id: OWN_ACCOUNT_ID }),
        }),
      );
    });
  });

  describe('called without a user workspace (API key, application, agent trigger)', () => {
    it.each([
      ['send', () => sendEmailTool],
      ['draft', () => draftEmailTool],
    ])(
      'refuses to %s from the private account of a member',
      async (_operation, getTool) => {
        const result = await getTool().execute(
          { ...baseInput, connectedAccountId: COLLEAGUE_ACCOUNT_ID },
          callerWithoutUserWorkspaceContext,
        );

        expect(result.success).toBe(false);
        expect(mockExecuteInWorkspaceContext).not.toHaveBeenCalled();
        expectNothingSentOrDrafted();
      },
    );

    it('falls back to a workspace-shared account, never to a private one', async () => {
      const result = await sendEmailTool.execute(
        baseInput,
        callerWithoutUserWorkspaceContext,
      );

      expect(result.success).toBe(true);
      expect(mockSendComposedEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          connectedAccount: expect.objectContaining({ id: SHARED_ACCOUNT_ID }),
        }),
      );
    });

    it('sends nothing when the workspace shares no account', async () => {
      connectedAccounts = connectedAccounts.filter(
        (connectedAccount) => connectedAccount.id !== SHARED_ACCOUNT_ID,
      );

      const result = await sendEmailTool.execute(
        baseInput,
        callerWithoutUserWorkspaceContext,
      );

      expect(result.success).toBe(false);
      expectNothingSentOrDrafted();
    });
  });

  describe('run as a workflow Send Email or Draft Email step', () => {
    it('sends from the account picked in the step, whoever runs the workflow', async () => {
      const result = await sendEmailTool.executeWorkflowStep(
        { ...baseInput, connectedAccountId: COLLEAGUE_ACCOUNT_ID },
        callerContext,
      );

      expect(result.success).toBe(true);
      expect(mockSendComposedEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          connectedAccount: expect.objectContaining({
            id: COLLEAGUE_ACCOUNT_ID,
          }),
        }),
      );
    });

    it('drafts in the account picked in the step when no member runs the workflow', async () => {
      const result = await draftEmailTool.executeWorkflowStep(
        { ...baseInput, connectedAccountId: COLLEAGUE_ACCOUNT_ID },
        callerWithoutUserWorkspaceContext,
      );

      expect(result.success).toBe(true);
      expect(mockCreateDraft).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ id: COLLEAGUE_ACCOUNT_ID }),
      );
    });

    it('still falls back to the first workspace account when no member runs the workflow', async () => {
      const result = await sendEmailTool.executeWorkflowStep(
        baseInput,
        callerWithoutUserWorkspaceContext,
      );

      expect(result.success).toBe(true);
      expect(mockSendComposedEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          connectedAccount: expect.objectContaining({
            id: COLLEAGUE_ACCOUNT_ID,
          }),
        }),
      );
    });

    it('refuses a connected account of another workspace', async () => {
      const result = await sendEmailTool.executeWorkflowStep(
        { ...baseInput, connectedAccountId: OTHER_WORKSPACE_ACCOUNT_ID },
        callerContext,
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('No connected account found for id');
      expectNothingSentOrDrafted();
    });
  });
});
