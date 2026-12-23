import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import chunk from 'lodash.chunk';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IsNull, Repository } from 'typeorm';

import { fromHealthCheckDataToResultDto } from 'src/engine/core-modules/application/application-health/utils/from-health-check-data-to-result-dto.util';
import { AppConnectionAccessService } from 'src/engine/core-modules/application/connection-provider/app-connection-access.service';
import { ConnectionProviderLifecycleHookService } from 'src/engine/core-modules/application/connection-provider/connection-provider-lifecycle-hook.service';
import { ConnectionProviderService } from 'src/engine/core-modules/application/connection-provider/connection-provider.service';
import { CONNECTION_CHECK_MAX_CONCURRENCY } from 'src/engine/core-modules/application/connection-provider/constants/connection-check-max-concurrency.constant';
import {
  CONNECTION_CHECK_RATE_LIMIT_MAX,
  CONNECTION_CHECK_RATE_LIMIT_WINDOW_MS,
} from 'src/engine/core-modules/application/connection-provider/constants/connection-check-rate-limit.constant';
import { type ConnectionCheckResultDTO } from 'src/engine/core-modules/application/connection-provider/dtos/connection-check-result.dto';
import { restrictConnectionCheckActionToProvider } from 'src/engine/core-modules/application/connection-provider/utils/restrict-connection-check-action-to-provider.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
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

  async runForConnectionProvider({
    connectionProviderId,
    workspaceId,
    userWorkspaceId,
    authContext,
  }: {
    connectionProviderId: string;
    workspaceId: string;
    userWorkspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<ConnectionCheckResultDTO[]> {
    const provider = await this.connectionProviderService.findOneByIdOrThrow({
      id: connectionProviderId,
      workspaceId,
    });

    if (!isDefined(provider.checkConnectionLogicFunctionUniversalIdentifier)) {
      return [];
    }

    // A connection that needs reconnecting already says so; checking it would only fail.
    const connectedAccounts = await this.connectedAccountRepository.find({
      where: buildConnectedAccountUsableByCallerWhere({
        baseWhere: {
          workspaceId,
          connectionProviderId: provider.id,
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
      `connection-check:${workspaceId}:${userWorkspaceId}:${provider.id}`,
      1,
      CONNECTION_CHECK_RATE_LIMIT_MAX,
      CONNECTION_CHECK_RATE_LIMIT_WINDOW_MS,
    );

    const results: ConnectionCheckResultDTO[] = [];

    for (const connectedAccountChunk of chunk(
      manageableConnectedAccounts,
      CONNECTION_CHECK_MAX_CONCURRENCY,
    )) {
      const settledResults = await Promise.allSettled(
        connectedAccountChunk.map(async (connectedAccount) => {
          const data =
            await this.connectionProviderLifecycleHookService.runCheckConnection(
              {
                provider,
                workspaceId,
                connectedAccountId: connectedAccount.id,
                authContext,
              },
            );

          return {
            connectedAccountId: connectedAccount.id,
            result: restrictConnectionCheckActionToProvider({
              result: fromHealthCheckDataToResultDto(data),
              provider,
            }),
          };
        }),
      );

      for (const settledResult of settledResults) {
        if (settledResult.status === 'fulfilled') {
          results.push(settledResult.value);
        }
      }
    }

    return results;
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
