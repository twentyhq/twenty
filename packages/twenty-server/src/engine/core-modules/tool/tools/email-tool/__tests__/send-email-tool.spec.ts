import { Test, type TestingModule } from '@nestjs/testing';

import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { FieldActorSource } from 'twenty-shared/types';
import { EMAIL_DOCUMENT_SCHEMA_VERSION } from 'twenty-shared/utils';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { SendEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/send-email-tool';
import { type EmailToolInput } from 'src/engine/core-modules/tool/tools/email-tool/types/email-tool-input.type';
import { SendEmailService } from 'src/modules/messaging/message-outbound-manager/services/send-email.service';

const buildComposedEmail = (shouldPersistMessage: boolean) => ({
  recipients: { to: ['test@example.com'], cc: [], bcc: [] },
  toRecipientsDisplay: 'test@example.com',
  sanitizedSubject: 'Subject',
  plainTextBody: 'body',
  sanitizedHtmlBody: '<p>body</p>',
  attachments: [],
  connectedAccount: { id: 'account-1' },
  messageChannelId: 'channel-1',
  shouldPersistMessage,
});

const sendResult = {
  headerMessageId: '<sent-message@mail.example.com>',
  messageExternalId: 'provider-message-id',
  threadExternalId: 'provider-thread-id',
};

const baseInput: EmailToolInput = {
  recipients: { to: 'test@example.com', cc: '', bcc: '' },
  subject: 'Subject',
  body: { type: 'text', text: 'body' },
  files: [],
};

describe('SendEmailTool', () => {
  let tool: SendEmailTool;
  let mockComposeEmail: jest.Mock;
  let mockComposeEmailForWorkflowStep: jest.Mock;
  let mockSendComposedEmail: jest.Mock;
  let mockPersistSentMessage: jest.Mock;
  let mockGetI18nInstance: jest.Mock;

  beforeEach(async () => {
    jest.clearAllMocks();

    mockComposeEmail = jest.fn();
    mockComposeEmailForWorkflowStep = jest.fn();
    mockSendComposedEmail = jest.fn().mockResolvedValue(sendResult);
    mockPersistSentMessage = jest.fn().mockResolvedValue({
      messageId: 'message-record-id',
      messageThreadId: 'message-thread-record-id',
    });
    mockGetI18nInstance = jest.fn(() => ({
      _: (descriptor: { id: string; message?: string }) =>
        descriptor.message ?? descriptor.id,
    }));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SendEmailTool,
        {
          provide: EmailComposerService,
          useValue: {
            composeEmail: mockComposeEmail,
            composeEmailForWorkflowStep: mockComposeEmailForWorkflowStep,
          },
        },
        {
          provide: SendEmailService,
          useValue: {
            sendComposedEmail: mockSendComposedEmail,
            persistSentMessage: mockPersistSentMessage,
          },
        },
        {
          provide: I18nService,
          useValue: { getI18nInstance: mockGetI18nInstance },
        },
      ],
    }).compile();

    tool = module.get(SendEmailTool);
  });

  it('returns the sent message identifiers when the message is persisted', async () => {
    mockComposeEmail.mockResolvedValue({
      success: true,
      data: buildComposedEmail(true),
    });

    const result = await tool.execute(baseInput, {
      workspaceId: 'workspace-1',
    });

    expect(result.success).toBe(true);
    expect(result.result).toMatchObject({
      headerMessageId: '<sent-message@mail.example.com>',
      threadExternalId: 'provider-thread-id',
      messageId: 'message-record-id',
      messageThreadId: 'message-thread-record-id',
    });
  });

  it('composes the email from the document its explicit body describes', async () => {
    mockComposeEmail.mockResolvedValue({
      success: true,
      data: buildComposedEmail(false),
    });

    await tool.execute(
      { ...baseInput, body: { type: 'text', text: 'Hi Ada,\n\nThanks' } },
      { workspaceId: 'workspace-1' },
    );

    expect(mockComposeEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        parameters: expect.objectContaining({
          body: {
            type: 'doc',
            attrs: { schemaVersion: EMAIL_DOCUMENT_SCHEMA_VERSION },
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', text: 'Hi Ada,' },
                  { type: 'hardBreak' },
                  { type: 'hardBreak' },
                  { type: 'text', text: 'Thanks' },
                ],
              },
            ],
          },
        }),
      }),
    );
  });

  it('persists the sent message under the acting workflow or agent', async () => {
    mockComposeEmail.mockResolvedValue({
      success: true,
      data: buildComposedEmail(true),
    });

    const actorMetadata = {
      source: FieldActorSource.WORKFLOW,
      name: 'Churn win-back',
      workspaceMemberId: null,
      context: { workflowId: 'workflow-id' },
    };

    await tool.execute(baseInput, {
      workspaceId: 'workspace-1',
      actorMetadata,
    });

    expect(mockPersistSentMessage).toHaveBeenCalledTimes(1);
    expect(mockPersistSentMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: 'workspace-1',
        createdBy: actorMetadata,
      }),
    );
  });

  it('returns the send identifiers without record ids when persistence is disabled', async () => {
    mockComposeEmail.mockResolvedValue({
      success: true,
      data: buildComposedEmail(false),
    });

    const result = await tool.execute(baseInput, {
      workspaceId: 'workspace-1',
    });

    expect(mockPersistSentMessage).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
    expect(result.result).toMatchObject({
      headerMessageId: '<sent-message@mail.example.com>',
      threadExternalId: 'provider-thread-id',
      messageId: undefined,
      messageThreadId: undefined,
    });
  });

  it('returns the composition error in the source locale', async () => {
    mockComposeEmail.mockResolvedValue({
      success: false,
      error: { id: 'no-recipients', message: 'No recipients specified' },
    });

    const result = await tool.execute(baseInput, {
      workspaceId: 'workspace-1',
    });

    expect(mockGetI18nInstance).toHaveBeenCalledWith(SOURCE_LOCALE);
    expect(mockSendComposedEmail).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      message: 'No recipients specified',
      error: 'No recipients specified',
    });
  });

  it('holds an agent or MCP call to the mailboxes its caller can use', async () => {
    mockComposeEmail.mockResolvedValue({
      success: true,
      data: buildComposedEmail(false),
    });

    await tool.execute(baseInput, { workspaceId: 'workspace-1' });

    expect(mockComposeEmail).toHaveBeenCalledTimes(1);
    expect(mockComposeEmailForWorkflowStep).not.toHaveBeenCalled();
  });

  it('sends from the account picked in a workflow step', async () => {
    mockComposeEmailForWorkflowStep.mockResolvedValue({
      success: true,
      data: buildComposedEmail(false),
    });

    const result = await tool.executeWorkflowStep(baseInput, {
      workspaceId: 'workspace-1',
    });

    expect(result.success).toBe(true);
    expect(mockComposeEmailForWorkflowStep).toHaveBeenCalledTimes(1);
    expect(mockComposeEmail).not.toHaveBeenCalled();
  });

  it('still succeeds without record ids when persistence fails', async () => {
    mockComposeEmail.mockResolvedValue({
      success: true,
      data: buildComposedEmail(true),
    });
    mockPersistSentMessage.mockResolvedValue(undefined);

    const result = await tool.execute(baseInput, {
      workspaceId: 'workspace-1',
    });

    expect(result.success).toBe(true);
    expect(result.result).toMatchObject({
      headerMessageId: '<sent-message@mail.example.com>',
      messageId: undefined,
      messageThreadId: undefined,
    });
  });
});
