import {
  EmailingDomainDriverException,
  EmailingDomainDriverExceptionCode,
} from 'src/engine/core-modules/emailing-domain/drivers/exceptions/emailing-domain-driver.exception';
import { UnsubscribeContentService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-content.service';
import { type UnsubscribeTokenService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-token.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { CampaignMailboxSenderService } from 'src/modules/emailing/services/campaign-mailbox-sender.service';
import { type EmailingDomainSenderService } from 'src/modules/emailing/services/emailing-domain-sender.service';
import { type GmailMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/drivers/gmail/services/gmail-message-outbound.service';
import { type ImapSmtpMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/drivers/imap/services/imap-smtp-message-outbound.service';
import { type MicrosoftMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/drivers/microsoft/services/microsoft-message-outbound.service';
import { ConnectedAccountProvider } from 'twenty-shared/types';

const CONNECTED_ACCOUNT = {
  id: 'connected-account-1',
  handle: 'jane@acme.com',
  provider: ConnectedAccountProvider.GOOGLE,
} as ConnectedAccountEntity;

const TEMPLATE = {
  subject: 'Hello {{v_t_0}}',
  text: 'Hi {{v_t_0}}',
  html: '<p>Hi {{v_h_0}}</p>',
};

describe('CampaignMailboxSenderService', () => {
  const findOne = jest.fn();
  const sendMessage = jest.fn();
  const sendMicrosoftMessage = jest.fn();
  const sendImapSmtpMessage = jest.fn();
  const findBlockedRecipientAddresses = jest.fn();

  const service = new CampaignMailboxSenderService(
    { findOne } as unknown as WorkspaceScopedRepository<ConnectedAccountEntity>,
    { sendMessage } as unknown as GmailMessageOutboundService,
    {
      sendMessage: sendMicrosoftMessage,
    } as unknown as MicrosoftMessageOutboundService,
    {
      sendMessage: sendImapSmtpMessage,
    } as unknown as ImapSmtpMessageOutboundService,
    { findBlockedRecipientAddresses } as unknown as EmailingDomainSenderService,
    new UnsubscribeContentService({
      sign: ({ emailAddress }: { emailAddress: string }) =>
        `token-${emailAddress}`,
    } as unknown as UnsubscribeTokenService),
    {
      get: () => 'https://api.twenty.test/some/path',
    } as unknown as TwentyConfigService,
  );

  const recipient = ({ email, name }: { email: string; name: string }) => ({
    email,
    replacements: { v_t_0: name, v_h_0: name },
  });

  beforeEach(() => {
    jest.resetAllMocks();
    findOne.mockResolvedValue(CONNECTED_ACCOUNT);
    findBlockedRecipientAddresses.mockResolvedValue(new Set());
  });

  it('sends each recipient a rendered message with an unsubscribe link served by the server', async () => {
    sendMessage.mockResolvedValue({
      headerMessageId: '<gmail-1@mail.gmail.com>',
      messageExternalId: 'gmail-message-1',
      threadExternalId: 'gmail-thread-1',
    });

    const outcome = await service.sendEmailBatch({
      workspaceId: 'workspace-1',
      connectedAccountId: CONNECTED_ACCOUNT.id,
      template: TEMPLATE,
      recipients: [recipient({ email: 'ada@example.com', name: 'Ada' })],
    });

    expect(outcome).toEqual({
      entries: [
        {
          recipientIndex: 0,
          messageId: 'gmail-message-1',
          headerMessageId: '<gmail-1@mail.gmail.com>',
          threadExternalId: 'gmail-thread-1',
          errorMessage: null,
        },
      ],
      suppressedRecipientIndexes: [],
    });

    const [sentMessage, sentFrom] = sendMessage.mock.calls[0];

    expect(sentFrom).toBe(CONNECTED_ACCOUNT);
    expect(sentMessage.to).toBe('ada@example.com');
    expect(sentMessage.subject).toBe('Hello Ada');
    expect(sentMessage.html).toContain('<p>Hi Ada</p>');
    expect(sentMessage.body).toContain(
      'https://api.twenty.test/emailing/unsubscribe',
    );
    expect(sentMessage.headers).toEqual(
      expect.arrayContaining([
        {
          name: 'List-Unsubscribe-Post',
          value: 'List-Unsubscribe=One-Click',
        },
      ]),
    );
  });

  it('skips suppressed recipients without sending to them', async () => {
    findBlockedRecipientAddresses.mockResolvedValue(
      new Set(['opted-out@example.com']),
    );

    const outcome = await service.sendEmailBatch({
      workspaceId: 'workspace-1',
      connectedAccountId: CONNECTED_ACCOUNT.id,
      template: TEMPLATE,
      recipients: [recipient({ email: 'Opted-Out@example.com', name: 'Bob' })],
    });

    expect(outcome).toEqual({ entries: [], suppressedRecipientIndexes: [0] });
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('throws when the first send fails so the batch is retried', async () => {
    sendMessage.mockRejectedValue(new Error('Rate limit exceeded'));

    await expect(
      service.sendEmailBatch({
        workspaceId: 'workspace-1',
        connectedAccountId: CONNECTED_ACCOUNT.id,
        template: TEMPLATE,
        recipients: [
          recipient({ email: 'ada@example.com', name: 'Ada' }),
          recipient({ email: 'grace@example.com', name: 'Grace' }),
        ],
      }),
    ).rejects.toThrow('Rate limit exceeded');
  });

  it('reports a later failure instead of throwing, so mailed recipients are not sent again', async () => {
    sendMessage
      .mockResolvedValueOnce({
        headerMessageId: '<gmail-1@mail.gmail.com>',
        messageExternalId: 'gmail-message-1',
      })
      .mockRejectedValueOnce(new Error('Rate limit exceeded'));

    const outcome = await service.sendEmailBatch({
      workspaceId: 'workspace-1',
      connectedAccountId: CONNECTED_ACCOUNT.id,
      template: TEMPLATE,
      recipients: [
        recipient({ email: 'ada@example.com', name: 'Ada' }),
        recipient({ email: 'grace@example.com', name: 'Grace' }),
        recipient({ email: 'linus@example.com', name: 'Linus' }),
      ],
    });

    expect(outcome.entries).toEqual([
      expect.objectContaining({
        recipientIndex: 0,
        messageId: 'gmail-message-1',
      }),
      expect.objectContaining({
        recipientIndex: 1,
        messageId: null,
        errorMessage: 'Rate limit exceeded',
      }),
    ]);
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });

  it('sends from an Outlook inbox through the Microsoft driver', async () => {
    findOne.mockResolvedValue({
      ...CONNECTED_ACCOUNT,
      provider: ConnectedAccountProvider.MICROSOFT,
    });
    sendMicrosoftMessage.mockResolvedValue({
      headerMessageId: '<outlook-1@outlook.com>',
      messageExternalId: 'outlook-message-1',
    });

    const outcome = await service.sendEmailBatch({
      workspaceId: 'workspace-1',
      connectedAccountId: CONNECTED_ACCOUNT.id,
      template: TEMPLATE,
      recipients: [recipient({ email: 'ada@example.com', name: 'Ada' })],
    });

    expect(outcome.entries).toEqual([
      expect.objectContaining({ messageId: 'outlook-message-1' }),
    ]);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('refuses an IMAP account that has no SMTP server to send through', async () => {
    findOne.mockResolvedValue({
      ...CONNECTED_ACCOUNT,
      provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
      connectionParameters: { IMAP: { host: 'imap.acme.com', port: 993 } },
    });

    await expect(
      service.sendEmailBatch({
        workspaceId: 'workspace-1',
        connectedAccountId: CONNECTED_ACCOUNT.id,
        template: TEMPLATE,
        recipients: [recipient({ email: 'ada@example.com', name: 'Ada' })],
      }),
    ).rejects.toThrow('is no longer an inbox that can send');
    expect(sendImapSmtpMessage).not.toHaveBeenCalled();
  });

  it('refuses to send once the inbox is no longer connected', async () => {
    findOne.mockResolvedValue(null);

    await expect(
      service.sendEmailBatch({
        workspaceId: 'workspace-1',
        connectedAccountId: CONNECTED_ACCOUNT.id,
        template: TEMPLATE,
        recipients: [recipient({ email: 'ada@example.com', name: 'Ada' })],
      }),
    ).rejects.toEqual(
      new EmailingDomainDriverException(
        `Connected account ${CONNECTED_ACCOUNT.id} is no longer an inbox that can send`,
        EmailingDomainDriverExceptionCode.CONFIGURATION_ERROR,
      ),
    );
  });
});
