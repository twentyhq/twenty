import { Injectable, Logger } from '@nestjs/common';

import {
  type Client,
  type PageCollection,
  PageIterator,
  type PageIteratorCallback,
} from '@microsoft/microsoft-graph-client';
import { isDefined } from 'twenty-shared/utils';

import {
  DiscoveredMessageFolder,
  MessageFolderDriver,
} from 'src/modules/messaging/message-folder-manager/interfaces/message-folder-driver.interface';

import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MicrosoftOAuth2ClientProvider } from 'src/modules/connected-account/oauth2-client-manager/drivers/microsoft/microsoft-oauth2-client.provider';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { shouldCreateFolderByDefault } from 'src/modules/messaging/message-folder-manager/utils/should-create-folder-by-default.util';
import { shouldSyncFolderByDefault } from 'src/modules/messaging/message-folder-manager/utils/should-sync-folder-by-default.util';
import { MicrosoftMessageListFetchErrorHandler } from 'src/modules/messaging/message-import-manager/drivers/microsoft/services/microsoft-message-list-fetch-error-handler.service';
import { StandardFolder } from 'src/modules/messaging/message-import-manager/drivers/types/standard-folder.type';
import { getStandardFolderByRegex } from 'src/modules/messaging/message-import-manager/drivers/utils/get-standard-folder-by-regex';

type MicrosoftGraphFolder = {
  id: string;
  displayName: string;
  childFolderCount?: number;
  parentFolderId?: string;
  wellKnownName?: string;
};

const MESSAGING_MICROSOFT_MAIL_FOLDERS_LIST_MAX_RESULT = 999;

@Injectable()
export class MicrosoftGetAllFoldersService implements MessageFolderDriver {
  private readonly logger = new Logger(MicrosoftGetAllFoldersService.name);

  constructor(
    private readonly microsoftOAuth2ClientProvider: MicrosoftOAuth2ClientProvider,
    private readonly microsoftMessageListFetchErrorHandler: MicrosoftMessageListFetchErrorHandler,
  ) {}

  async getAllMessageFolders(
    connectedAccount: Pick<
      ConnectedAccountEntity,
      'id' | 'handle' | 'provider'
    >,
    messageChannel: Pick<MessageChannelEntity, 'messageFolderImportPolicy'>,
  ): Promise<DiscoveredMessageFolder[]> {
    try {
      const microsoftClient =
        await this.microsoftOAuth2ClientProvider.getClient(connectedAccount.id);

      const folders = await this.listAllFolders(
        microsoftClient,
        connectedAccount.id,
      );

      const rootFolderId = this.getRootFolderId(folders);
      const folderInfos: DiscoveredMessageFolder[] = [];

      for (const folder of folders) {
        if (!folder.displayName) {
          continue;
        }

        const standardFolder = this.getStandardFolder(folder);

        if (!shouldCreateFolderByDefault(standardFolder)) {
          continue;
        }

        const isSentFolder = this.isSentFolder(standardFolder);
        const isSynced = shouldSyncFolderByDefault(
          messageChannel.messageFolderImportPolicy,
        );

        folderInfos.push({
          externalId: folder.id,
          name: folder.displayName,
          isSynced,
          isSentFolder,
          parentFolderId: this.getParentFolderId(
            folder.parentFolderId,
            rootFolderId,
          ),
        });
      }

      this.logger.debug(
        `Found ${folderInfos.length} folders for Microsoft connected account ${connectedAccount.id}`,
      );

      return folderInfos;
    } catch (error) {
      this.logger.error(
        `Failed to get Microsoft folders for connected account ${connectedAccount.id}:`,
        error,
      );

      throw error;
    }
  }

  // /me/mailFolders only returns top-level folders, so nested ones are
  // fetched level by level through each parent's childFolders.
  private async listAllFolders(
    microsoftClient: Client,
    connectedAccountId: string,
  ): Promise<MicrosoftGraphFolder[]> {
    const folders: MicrosoftGraphFolder[] = [];

    let currentLevelFolders = await this.listFolders(
      microsoftClient,
      '/me/mailFolders',
      connectedAccountId,
    );

    while (currentLevelFolders.length > 0) {
      folders.push(...currentLevelFolders);

      const nextLevelFolders: MicrosoftGraphFolder[] = [];

      for (const folder of currentLevelFolders) {
        if (
          !folder.childFolderCount ||
          !shouldCreateFolderByDefault(this.getStandardFolder(folder))
        ) {
          continue;
        }

        nextLevelFolders.push(
          ...(await this.listFolders(
            microsoftClient,
            `/me/mailFolders/${folder.id}/childFolders`,
            connectedAccountId,
          )),
        );
      }

      currentLevelFolders = nextLevelFolders;
    }

    return folders;
  }

  private async listFolders(
    microsoftClient: Client,
    path: string,
    connectedAccountId: string,
  ): Promise<MicrosoftGraphFolder[]> {
    const firstPage: PageCollection = await microsoftClient
      .api(path)
      .version('beta')
      .top(MESSAGING_MICROSOFT_MAIL_FOLDERS_LIST_MAX_RESULT)
      .get()
      .catch((error) => {
        this.logger.error(
          `Connected account ${connectedAccountId}: Error fetching folders: ${error.message}`,
        );

        return this.microsoftMessageListFetchErrorHandler.handleError(error);
      });

    const folders: MicrosoftGraphFolder[] = [];

    const callback: PageIteratorCallback = (folder: MicrosoftGraphFolder) => {
      folders.push(folder);

      return true;
    };

    const pageIterator = new PageIterator(microsoftClient, firstPage, callback);

    await pageIterator.iterate().catch((error: unknown) => {
      this.microsoftMessageListFetchErrorHandler.handleError(error);
    });

    return folders;
  }

  private getStandardFolder(
    folder: MicrosoftGraphFolder,
  ): StandardFolder | null {
    return isDefined(folder.wellKnownName)
      ? getStandardFolderByRegex(folder.wellKnownName)
      : null;
  }

  private isSentFolder(standardFolder: StandardFolder | null): boolean {
    return standardFolder === StandardFolder.SENT;
  }

  // Standard folders point at a root parentFolderId that the API response never
  // includes, so it is detected here and stripped to flatten the hierarchy.
  private getRootFolderId(folders: MicrosoftGraphFolder[]): string | null {
    for (const folder of folders) {
      if (isDefined(folder.wellKnownName) && isDefined(folder.parentFolderId)) {
        return folder.parentFolderId;
      }
    }

    return null;
  }

  private getParentFolderId(
    parentFolderId: string | undefined,
    rootFolderId: string | null,
  ): string | null {
    if (!isDefined(parentFolderId)) {
      return null;
    }

    if (parentFolderId === rootFolderId) {
      return null;
    }

    return parentFolderId;
  }
}
