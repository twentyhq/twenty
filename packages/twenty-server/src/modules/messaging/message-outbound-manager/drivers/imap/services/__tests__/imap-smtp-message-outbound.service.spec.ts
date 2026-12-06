import { type Repository } from 'typeorm';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { type ImapClientProvider } from 'src/modules/messaging/message-import-manager/drivers/imap/providers/imap-client.provider';
import { type ImapFindDraftsFolderService } from 'src/modules/messaging/message-import-manager/drivers/imap/services/imap-find-drafts-folder.service';
import { type SmtpClientProvider } from 'src/modules/messaging/message-import-manager/drivers/smtp/providers/smtp-client.provider';
import { ImapSmtpMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/drivers/imap/services/imap-smtp-message-outbound.service';

const CONNECTED_ACCOUNT = {
  id: 'connected-account-1',
  workspaceId: 'workspace-1',
  handle: 'jane@acme.com',
  connectionParameters: {
    IMAP: { host: 'imap.acme.com', port: 993 },
    SMTP: { host: 'smtp.acme.com', port: 465 },
  },
} as unknown as ConnectedAccountEntity;

describe('ImapSmtpMessageOutboundService', () => {
  const sendMail = jest.fn();
  const append = jest.fn();
  const closeClient = jest.fn();

  const service = new ImapSmtpMessageOutboundService(
    { getClient: async () => ({ sendMail }) } as unknown as SmtpClientProvider,
    {
      getClient: async () => ({
        append,
        enabled: new Set(),
      }),
      closeClient,
    } as unknown as ImapClientProvider,
    {} as ImapFindDraftsFolderService,
    {
      findOne: async () => ({ id: 'message-channel-1' }),
    } as unknown as Repository<MessageChannelEntity>,
    {
      findOne: async () => ({ externalId: 'Sent' }),
    } as unknown as WorkspaceScopedRepository<MessageFolderEntity>,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    // MailComposer builds the message on a stream, which fake timers stall.
    jest.useRealTimers();
  });

  it('reports a message SMTP accepted as sent even when copying it to the Sent folder fails', async () => {
    append.mockRejectedValue(new Error('Mailbox is full'));

    const result = await service.sendMessage(
      {
        to: 'ada@example.com',
        subject: 'Hello',
        body: 'Hi',
        html: '<p>Hi</p>',
      },
      CONNECTED_ACCOUNT,
    );

    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(append).toHaveBeenCalledTimes(1);
    expect(closeClient).toHaveBeenCalledTimes(1);
    expect(result.headerMessageId).toBeDefined();
  });
});
