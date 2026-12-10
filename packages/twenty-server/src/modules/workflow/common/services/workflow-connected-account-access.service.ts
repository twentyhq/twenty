import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isValidUuid } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { isConnectedAccountUsableByWorkflow } from 'src/modules/workflow/common/utils/is-connected-account-usable-by-workflow.util';

@Injectable()
export class WorkflowConnectedAccountAccessService {
  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
  ) {}

  async areConnectedAccountsUsable({
    workspaceId,
    connectedAccountIds,
    applicationId,
    workflowCreatedByUserWorkspaceId,
  }: {
    workspaceId: string;
    connectedAccountIds: string[];
    applicationId: string;
    workflowCreatedByUserWorkspaceId: string | null;
  }): Promise<boolean> {
    if (connectedAccountIds.length === 0) {
      return true;
    }

    if (!connectedAccountIds.every(isValidUuid)) {
      return false;
    }

    const connectedAccounts = await this.connectedAccountRepository.find({
      where: { id: In(connectedAccountIds), workspaceId },
      select: {
        id: true,
        applicationId: true,
        scope: true,
        userWorkspaceId: true,
      },
    });

    const connectedAccountsById = new Map(
      connectedAccounts.map((connectedAccount) => [
        connectedAccount.id,
        connectedAccount,
      ]),
    );

    return connectedAccountIds.every((connectedAccountId) =>
      isConnectedAccountUsableByWorkflow({
        connectedAccount: connectedAccountsById.get(connectedAccountId) ?? null,
        applicationId,
        workflowCreatedByUserWorkspaceId,
      }),
    );
  }
}
