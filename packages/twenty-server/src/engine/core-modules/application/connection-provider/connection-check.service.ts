import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull, Repository } from 'typeorm';

import { fromHealthCheckDataToResultDto } from 'src/engine/core-modules/application/application-health/utils/from-health-check-data-to-result-dto.util';
import { AppConnectionAccessService } from 'src/engine/core-modules/application/connection-provider/app-connection-access.service';
import { ConnectionProviderLifecycleHookService } from 'src/engine/core-modules/application/connection-provider/connection-provider-lifecycle-hook.service';
import { ConnectionProviderService } from 'src/engine/core-modules/application/connection-provider/connection-provider.service';
import {
  CONNECTION_CHECK_RATE_LIMIT_MAX,
  CONNECTION_CHECK_RATE_LIMIT_WINDOW_MS,
} from 'src/engine/core-modules/application/connection-provider/constants/connection-check-rate-limit.constant';
import { type ConnectionCheckResultDTO } from 'src/engine/core-modules/application/connection-provider/dtos/connection-check-result.dto';
import { restrictConnectionCheckActionToProvider } from 'src/engine/core-modules/application/connection-provider/utils/restrict-connection-check-action-to-provider.util';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { buildConnectedAccountUsableByCallerWhere } from 'src/engine/metadata-modules/connected-account/utils/build-connected-account-usable-by-caller-where.util';

@Injectable()
export class ConnectionCheckService {
  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    private readonly connectionProviderService: ConnectionProviderService,
    private readonly appConnectionAccessService: AppConnectionAccessService,
    private readonly connectionProviderLifecycleHookService: ConnectionProviderLifecycleHookService,
    private readonly throttlerService: ThrottlerService,
  ) {}

  async runForApplication({
    applicationId,
    workspaceId,
    userId,
    userWorkspaceId,
  }: {
    applicationId: string;
    workspaceId: string;
    userId: string;
    userWorkspaceId: string;
  }): Promise<ConnectionCheckResultDTO[]> {
    const providers =
      await this.connectionProviderService.findManyWithConnectionCheckByApplication(
        { applicationId, workspaceId },
      );

    if (!isNonEmptyArray(providers)) {
      return [];
    }

    // A connection that needs reconnecting already says so; checking it would only fail.
    const connectedAccounts = await this.connectedAccountRepository.find({
      where: buildConnectedAccountUsableByCallerWhere({
        baseWhere: {
          workspaceId,
          applicationId,
          connectionProviderId: In(providers.map((provider) => provider.id)),
          archivedAt: IsNull(),
          authFailedAt: IsNull(),
        },
        userWorkspaceId,
      }),
    });

    const manageableConnectedAccounts =
      await this.filterConnectedAccountsCallerCanManage({
        connectedAccounts,
        workspaceId,
        userWorkspaceId,
      });

    if (!isNonEmptyArray(manageableConnectedAccounts)) {
      return [];
    }

    await this.throttlerService.tokenBucketThrottleOrThrow(
      `connection-check:${workspaceId}:${userWorkspaceId}:${applicationId}`,
      1,
      CONNECTION_CHECK_RATE_LIMIT_MAX,
      CONNECTION_CHECK_RATE_LIMIT_WINDOW_MS,
    );

    const providerById = new Map(
      providers.map((provider) => [provider.id, provider]),
    );

    const results = await Promise.all(
      manageableConnectedAccounts.map(async (connectedAccount) => {
        const provider = isDefined(connectedAccount.connectionProviderId)
          ? providerById.get(connectedAccount.connectionProviderId)
          : undefined;

        if (!isDefined(provider)) {
          return null;
        }

        const data =
          await this.connectionProviderLifecycleHookService.runCheckConnection({
            provider,
            workspaceId,
            connectedAccountId: connectedAccount.id,
            userId,
            userWorkspaceId,
          });

        return {
          connectedAccountId: connectedAccount.id,
          result: restrictConnectionCheckActionToProvider({
            result: fromHealthCheckDataToResultDto(data),
            provider,
          }),
        };
      }),
    );

    return results.filter(isDefined);
  }

  private async filterConnectedAccountsCallerCanManage({
    connectedAccounts,
    workspaceId,
    userWorkspaceId,
  }: {
    connectedAccounts: ConnectedAccountEntity[];
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<ConnectedAccountEntity[]> {
    const canManage = async (isWorkspaceShared: boolean) => {
      const hasConnectionOfScope = connectedAccounts.some(
        (connectedAccount) =>
          (connectedAccount.scope === 'WORKSPACE') === isWorkspaceShared,
      );

      if (!hasConnectionOfScope) {
        return false;
      }

      return this.appConnectionAccessService.canCallerManageConnection({
        isWorkspaceShared,
        workspaceId,
        userWorkspaceId,
      });
    };

    const [canManageWorkspaceShared, canManageOwn] = await Promise.all([
      canManage(true),
      canManage(false),
    ]);

    return connectedAccounts.filter((connectedAccount) =>
      connectedAccount.scope === 'WORKSPACE'
        ? canManageWorkspaceShared
        : canManageOwn,
    );
  }
}
