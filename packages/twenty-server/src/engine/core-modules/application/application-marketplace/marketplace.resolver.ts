import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ApplicationBillingPriceService } from 'src/engine/core-modules/application/application-billing-price/application-billing-price.service';
import { ApplicationRegistrationExceptionFilter } from 'src/engine/core-modules/application/application-registration/application-registration-exception-filter';
import { MarketplaceAppDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app.dto';
import { MarketplaceAppDetailDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app-detail.dto';
import { MarketplaceQueryService } from 'src/engine/core-modules/application/application-marketplace/marketplace-query.service';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { MarketplaceCatalogSyncCronJob } from 'src/engine/core-modules/application/application-marketplace/crons/marketplace-catalog-sync.cron.job';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

const MARKETPLACE_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};

@MetadataResolver()
@UseFilters(
  ApplicationRegistrationExceptionFilter,
  AuthGraphqlApiExceptionFilter,
)
@UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
export class MarketplaceResolver {
  constructor(
    private readonly marketplaceQueryService: MarketplaceQueryService,
    @InjectMessageQueue(MessageQueue.cronQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly applicationBillingPriceService: ApplicationBillingPriceService,
  ) {}

  @Query(() => [MarketplaceAppDTO])
  @UseGuards(AccessPolicyGuard(MARKETPLACE_READ_ACCESS_POLICY))
  async findManyMarketplaceApps(
    @Args({
      name: 'universalIdentifiers',
      type: () => [String],
      nullable: true,
    })
    universalIdentifiers: string[] | undefined,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<MarketplaceAppDTO[]> {
    return this.marketplaceQueryService.findManyMarketplaceApps({
      universalIdentifiers,
      shouldIncludeConnectListings: true,
      shouldIncludeMcpServerApplications: await this.isMcpServersEnabled(
        workspace.id,
      ),
    });
  }

  @Query(() => MarketplaceAppDetailDTO)
  @UseGuards(AccessPolicyGuard(MARKETPLACE_READ_ACCESS_POLICY))
  async findMarketplaceAppDetail(
    @Args('universalIdentifier') universalIdentifier: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<MarketplaceAppDetailDTO> {
    const detail = await this.marketplaceQueryService.findMarketplaceAppDetail({
      universalIdentifier,
      shouldIncludeConnectListings: true,
      shouldIncludeMcpServerApplications: await this.isMcpServersEnabled(
        workspace.id,
      ),
      shouldIncludeBillingPrices:
        this.applicationBillingPriceService.shouldShowApplicationPrices(),
    });

    const billingPrices =
      (await this.applicationBillingPriceService.findInstalledApplicationPrices(
        {
          workspaceId: workspace.id,
          applicationUniversalIdentifier: detail.universalIdentifier,
        },
      )) ?? detail.billingPrices;

    return {
      ...detail,
      billingPrices,
      planPriceInclusions:
        await this.applicationBillingPriceService.findPlanPriceInclusions({
          workspaceId: workspace.id,
          applicationUniversalIdentifier: detail.universalIdentifier,
          billingPrices,
        }),
    };
  }

  private isMcpServersEnabled(workspaceId: string): Promise<boolean> {
    return this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
      workspaceId,
    );
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: true,
          playground: true,
          workspaceAgnostic: false,
        },
        apiKey: true,
        oauthClient: true,
        application: false,
      },
      requiredPermissionFlags: [PermissionFlagType.MARKETPLACE_APPS],
    }),
  )
  async syncMarketplaceCatalog(): Promise<boolean> {
    await this.messageQueueService.add(
      MarketplaceCatalogSyncCronJob.name,
      {},
      { id: 'marketplace-catalog-sync', isSystemJob: true }, // Avoids triggering multiple pending jobs
    );

    return true;
  }
}
