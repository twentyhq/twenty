import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { ConnectedAccountProvider } from 'twenty-shared/types';
import {
  assertUnreachable,
  haveSameValues,
  isDefined,
} from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { CONNECTED_ACCOUNT_MEMBER_EMAILS_CHANGED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-member-emails-changed.constant';
import { type ConnectedAccountMemberEmailsChangedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-member-emails-changed.type';
import { MEMBER_EMAIL_PROVIDERS } from 'src/engine/metadata-modules/connected-account/constants/member-email-providers.constant';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { GoogleEmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/drivers/google/services/google-email-alias-manager.service';
import { MicrosoftEmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/drivers/microsoft/services/microsoft-email-alias-manager.service';

@Injectable()
export class EmailAliasManagerService {
  constructor(
    private readonly googleEmailAliasManagerService: GoogleEmailAliasManagerService,
    private readonly microsoftEmailAliasManagerService: MicrosoftEmailAliasManagerService,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
  ) {}

  async onAccountConnected({
    connectedAccountId,
    workspaceId,
    hasMessaging,
    isNewConnection,
  }: {
    connectedAccountId: string;
    workspaceId: string;
    hasMessaging: boolean;
    isNewConnection: boolean;
  }) {
    const connectedAccount =
      await this.connectedAccountRepository.findOneByOrFail({
        id: connectedAccountId,
        workspaceId,
      });

    await this.refreshHandleAliases({
      connectedAccount,
      workspaceId,
      hasMessaging,
      isNewConnection,
    });
  }

  async refreshHandleAliases({
    connectedAccount,
    workspaceId,
    isNewConnection = false,
    hasMessaging = true,
  }: {
    connectedAccount: ConnectedAccountEntity;
    workspaceId: string;
    isNewConnection?: boolean;
    hasMessaging?: boolean;
  }): Promise<string[]> {
    const accountHasMailbox =
      hasMessaging &&
      (await this.messageChannelRepository.exists({
        where: { connectedAccountId: connectedAccount.id, workspaceId },
      }));

    if (!accountHasMailbox) {
      if (isNewConnection) {
        this.emitMemberEmailsChanged({
          connectedAccount,
          workspaceId,
          aliases: [],
        });
      }

      return connectedAccount.handleAliases ?? [];
    }

    const { handleAliases, memberEmailAliases } =
      await this.getHandleAliasesFromProvider(connectedAccount);

    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      await this.connectedAccountRepository.update(
        { id: connectedAccount.id, workspaceId },
        { handleAliases, memberEmailAliases },
      );
    }, authContext);

    const previousAliases = connectedAccount.memberEmailAliases ?? [];

    if (
      isNewConnection ||
      !haveSameValues(previousAliases, memberEmailAliases)
    ) {
      // Both sides of a collision can change, including the owner left after removal.
      this.emitMemberEmailsChanged({
        connectedAccount,
        workspaceId,
        aliases: [...previousAliases, ...memberEmailAliases],
      });
    }

    return handleAliases;
  }

  private emitMemberEmailsChanged({
    connectedAccount,
    workspaceId,
    aliases,
  }: {
    connectedAccount: ConnectedAccountEntity;
    workspaceId: string;
    aliases: string[];
  }) {
    if (
      connectedAccount.scope !== 'USER' ||
      isDefined(connectedAccount.archivedAt) ||
      !MEMBER_EMAIL_PROVIDERS.includes(connectedAccount.provider)
    ) {
      return;
    }

    this.workspaceEventEmitter.emitCustomBatchEvent<ConnectedAccountMemberEmailsChangedEvent>(
      CONNECTED_ACCOUNT_MEMBER_EMAILS_CHANGED_EVENT,
      [{ emails: [connectedAccount.handle, ...aliases] }],
      workspaceId,
    );
  }

  private async getHandleAliasesFromProvider(
    connectedAccount: ConnectedAccountEntity,
  ) {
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
        return {
          handleAliases: connectedAccount.handleAliases ?? [],
          memberEmailAliases: [],
        };
      default:
        return assertUnreachable(
          connectedAccount.provider,
          `Email alias manager for provider ${connectedAccount.provider} is not implemented`,
        );
    }
  }
}
