import { EmailOperation } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';

import { FindConnectedAccountsToolInputZodSchema } from 'src/engine/core-modules/tool/tools/email-tool/find-connected-accounts-tool.schema';
import { type FindConnectedAccountsToolInput } from 'src/engine/core-modules/tool/tools/email-tool/types/find-connected-accounts-tool-input.type';
import { getDraftEmailUnavailableReason } from 'src/engine/metadata-modules/connected-account/utils/get-draft-email-unavailable-reason.util';
import { filterConnectedAccountsByHandle } from 'src/engine/core-modules/tool/tools/email-tool/utils/filter-connected-accounts-by-handle.util';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';

@Injectable()
export class FindConnectedAccountsTool implements Tool {
  description =
    'List the mailboxes the caller can use with send_email and draft_email. Returns id, handle, provider, scope, aliases and canDraftEmail. Pass a returned id as connectedAccountId. Only a mailbox with canDraftEmail true can save drafts: when it is false, draftEmailUnavailableReason says why, so never use that mailbox for a draft and tell the user the reason. If more than one mailbox fits, ask the user which one to use rather than guessing.';
  inputSchema = FindConnectedAccountsToolInputZodSchema;
  isReadOnly = true;

  constructor(
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
  ) {}

  async execute(
    { handle }: FindConnectedAccountsToolInput,
    { workspaceId, userWorkspaceId }: ToolExecutionContext,
  ): Promise<ToolOutput> {
    const mailboxAccounts =
      await this.connectedAccountMetadataService.findMailboxesUsableByCaller({
        workspaceId,
        userWorkspaceId,
        operation: EmailOperation.SEND,
      });

    const matchingAccounts = isNonEmptyString(handle)
      ? filterConnectedAccountsByHandle({
          connectedAccounts: mailboxAccounts,
          handle,
        })
      : mailboxAccounts;

    const records = matchingAccounts.map((connectedAccount) => {
      const draftEmailUnavailableReason =
        getDraftEmailUnavailableReason(connectedAccount);

      return {
        id: connectedAccount.id,
        handle: connectedAccount.handle,
        handleAliases: connectedAccount.handleAliases,
        provider: connectedAccount.provider,
        name: connectedAccount.name,
        scope: connectedAccount.scope,
        canDraftEmail: !isDefined(draftEmailUnavailableReason),
        ...(isDefined(draftEmailUnavailableReason) && {
          draftEmailUnavailableReason,
        }),
      };
    });

    return {
      success: true,
      message: `Found ${records.length} connectedAccount record${records.length === 1 ? '' : 's'}`,
      result: {
        records,
        count: String(records.length),
      },
    };
  }
}
