import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { PermissionFlagType } from 'twenty-shared/constants';
import { isValidUuid } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { isConnectedAccountUsableByWorkflow } from 'src/modules/workflow/common/utils/is-connected-account-usable-by-workflow.util';

@Injectable()
export class WorkflowConnectedAccountAccessService {
  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    private readonly settingPermissionsService: SettingPermissionsService,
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

    const areAllUsable = connectedAccountIds.every((connectedAccountId) =>
      isConnectedAccountUsableByWorkflow({
        connectedAccount: connectedAccountsById.get(connectedAccountId) ?? null,
        applicationId,
        workflowCreatedByUserWorkspaceId,
      }),
    );

    if (!areAllUsable) {
      return false;
    }

    return (
      connectedAccounts.every(({ scope }) => scope !== 'USER') ||
      this.settingPermissionsService.applicationHasPermissionFlag({
        workspaceId,
        applicationId,
        permissionFlag: PermissionFlagType.RUN_AS_WORKSPACE_MEMBER,
      })
    );
  }
}
