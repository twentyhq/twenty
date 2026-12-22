import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { ConnectedAccountProvider } from 'twenty-shared/types';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { CONNECTED_ACCOUNT_HANDLES_ADDED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-handles-added.constant';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type ConnectedAccountHandlesAddedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-handles-added.type';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { GoogleEmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/drivers/google/services/google-email-alias-manager.service';
import { MicrosoftEmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/drivers/microsoft/services/microsoft-email-alias-manager.service';

@Injectable()
export class EmailAliasManagerService {
  constructor(
    private readonly googleEmailAliasManagerService: GoogleEmailAliasManagerService,
    private readonly microsoftEmailAliasManagerService: MicrosoftEmailAliasManagerService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
  ) {}

  public async refreshHandleAliases(
    connectedAccount: ConnectedAccountEntity,
    workspaceId: string,
  ): Promise<string[]> {
    const accountHasMailbox = await this.messageChannelRepository.exists({
      where: { connectedAccountId: connectedAccount.id, workspaceId },
    });

    if (!accountHasMailbox) {
      return connectedAccount.handleAliases ?? [];
    }

    const handleAliases =
      await this.getHandleAliasesFromProvider(connectedAccount);

    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      await this.connectedAccountRepository.update(
        { id: connectedAccount.id, workspaceId },
        {
          handleAliases,
        },
      );
    }, authContext);

    const hasNewAlias = handleAliases.some(
      (alias) => !connectedAccount.handleAliases?.includes(alias),
    );

    if (hasNewAlias) {
      this.workspaceEventEmitter.emitCustomBatchEvent<ConnectedAccountHandlesAddedEvent>(
        CONNECTED_ACCOUNT_HANDLES_ADDED_EVENT,
        [
          {
            connectedAccountId: connectedAccount.id,
            userWorkspaceId: connectedAccount.userWorkspaceId,
          },
        ],
        workspaceId,
      );
    }

    return handleAliases;
  }

  private async getHandleAliasesFromProvider(
    connectedAccount: ConnectedAccountEntity,
  ): Promise<string[]> {
    switch (connectedAccount.provider) {
      case ConnectedAccountProvider.MICROSOFT:
        return this.microsoftEmailAliasManagerService.getHandleAliases(
          connectedAccount,
        );
      case ConnectedAccountProvider.GOOGLE:
        return this.googleEmailAliasManagerService.getHandleAliases(
          connectedAccount,
        );
      case ConnectedAccountProvider.IMAP_SMTP_CALDAV:
      case ConnectedAccountProvider.OIDC:
      case ConnectedAccountProvider.SAML:
      case ConnectedAccountProvider.EMAIL_GROUP:
      case ConnectedAccountProvider.APP:
        return isDefined(connectedAccount.handleAliases)
          ? connectedAccount.handleAliases
          : [];
      default:
        return assertUnreachable(
          connectedAccount.provider,
          `Email alias manager for provider ${connectedAccount.provider} is not implemented`,
        );
    }
  }
}
