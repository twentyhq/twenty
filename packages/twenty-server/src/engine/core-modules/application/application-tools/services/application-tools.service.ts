import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import {
  normalizeLegacyCompliantRoleManifest,
  toLegacyInboxChannelPermission,
} from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey, SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { ApplicationBillingPriceService } from 'src/engine/core-modules/application/application-billing-price/application-billing-price.service';
import { type MarketplaceAppDetailDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app-detail.dto';
import { MarketplaceAppDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app.dto';
import { MarketplaceQueryService } from 'src/engine/core-modules/application/application-marketplace/marketplace-query.service';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import {
  type ApplicationToolSummary,
  type InstalledApplicationSummary,
  type InstalledApplicationVariableSummary,
} from 'src/engine/core-modules/application/application-tools/types/application-tool-summary.type';
import { ApplicationVariableEntityService } from 'src/engine/core-modules/application/application-variable/application-variable.service';
import { buildApplicationLogoUrl } from 'src/engine/core-modules/application/utils/build-application-logo-url.util';
import { doesApplicationBillCredits } from 'src/engine/core-modules/application/utils/does-application-bill-credits.util';
import { toApplicationBillingOperationAmountsSummary } from 'src/engine/core-modules/application/application-tools/utils/to-application-billing-operation-amounts-summary.util';
import { toApplicationBillingOperationAmountDtos } from 'src/engine/core-modules/application/utils/to-application-billing-operation-amount-dtos.util';
import { toApplicationBillingPriceDto } from 'src/engine/core-modules/application/utils/to-application-billing-price-dto.util';
import { getApplicationAuthorDisplayName } from 'src/engine/core-modules/application/application-registration/utils/get-application-author-display-name.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type FlatApplicationVariableMaps } from 'src/engine/metadata-modules/flat-application-variable/types/flat-application-variable-maps.type';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ReviewedMarketplaceApp = {
  detail: MarketplaceAppDetailDTO;
  hasMcpServers: boolean;
};

export type MarketplaceKind = 'application' | 'mcpServer' | 'all';

@Injectable()
export class ApplicationToolsService {
  constructor(
    private readonly marketplaceQueryService: MarketplaceQueryService,
    private readonly applicationService: ApplicationService,
    private readonly applicationVariableService: ApplicationVariableEntityService,
    private readonly applicationBillingPriceService: ApplicationBillingPriceService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  // An unlisted package is whatever its author uploaded: it must never reach the AI
  async findReviewedMarketplaceApps({
    workspaceId,
    kind = 'all',
  }: {
    workspaceId: string;
    kind?: MarketplaceKind;
  }): Promise<MarketplaceAppDTO[]> {
    const apps = await this.marketplaceQueryService.findManyMarketplaceApps({
      isListed: true,
      shouldIncludeMcpServerApplications:
        await this.isMcpServersEnabled(workspaceId),
    });

    return apps.filter((app) => {
      switch (kind) {
        case 'application':
          return !app.hasMcpServers;
        case 'mcpServer':
          return app.hasMcpServers;
        default:
          return true;
      }
    });
  }

  async findReviewedMarketplaceApp({
    workspaceId,
    universalIdentifier,
  }: {
    workspaceId: string;
    universalIdentifier: string;
  }): Promise<ReviewedMarketplaceApp | undefined> {
    const shouldIncludeMcpServerApplications =
      await this.isMcpServersEnabled(workspaceId);
    const [app] = await this.marketplaceQueryService.findManyMarketplaceApps({
      universalIdentifiers: [universalIdentifier],
      isListed: true,
      shouldIncludeMcpServerApplications,
    });

    if (!isDefined(app)) {
      return undefined;
    }

    const detail = await this.marketplaceQueryService.findMarketplaceAppDetail({
      universalIdentifier,
      shouldIncludeMcpServerApplications,
      shouldIncludeBillingPrices:
        this.applicationBillingPriceService.shouldShowApplicationPrices(),
    });

    return detail.isListed
      ? { detail, hasMcpServers: app.hasMcpServers }
      : undefined;
  }

  toMarketplaceApplicationSummary({
    detail,
    hasMcpServers,
    authContext,
  }: ReviewedMarketplaceApp & {
    authContext?: WorkspaceAuthContext;
  }): ApplicationToolSummary {
    const { manifest, universalIdentifier } = detail;
    const defaultRole = manifest?.roles?.find(
      (role) =>
        role.universalIdentifier === detail.defaultRoleUniversalIdentifier,
    );

    return {
      universalIdentifier,
      name: detail.name,
      description: detail.description,
      author: detail.author,
      logoUrl: detail.logoUrl,
      version: detail.latestAvailableVersion,
      isReviewedByTwenty: detail.isListed,
      hasMcpServers,
      role: isDefined(defaultRole)
        ? toLegacyInboxChannelPermission(
            normalizeLegacyCompliantRoleManifest({
              role: defaultRole,
              applicationUniversalIdentifier: universalIdentifier,
            }),
          )
        : undefined,
      objects: (detail.objects ?? []).map((object) => ({
        universalIdentifier: object.universalIdentifier,
        labelPlural: object.labelPlural,
      })),
      requestedCapabilities: detail.requestedCapabilities,
      requestedIframeMediaPermissions: detail.requestedIframeMediaPermissions,
      billsCredits: detail.billsCredits,
      billingPrices: detail.billingPrices.map(
        ({ amountCents, currency, per, freeQuantity }) => ({
          amountCents,
          currency,
          per,
          freeQuantity,
        }),
      ),
      ...toApplicationBillingOperationAmountsSummary(
        detail.billingOperationAmounts,
      ),
      pricingDescription: detail.pricingDescription,
      variablesToConfigure: Object.entries(
        manifest?.application?.applicationVariables ?? {},
      )
        .filter(
          ([, variable]) => variable.scope !== 'USER' && !variable.isDeprecated,
        )
        .map(([key, variable]) => ({
          key,
          label: variable.label ?? key,
          isSecret: variable.isSecret ?? false,
          isRequired: variable.isRequired ?? false,
        })),
      settingsUrl: this.buildSettingsUrl({
        authContext,
        pathname: getSettingsPath(SettingsPath.AvailableApplicationDetail, {
          availableApplicationId: universalIdentifier,
        }),
      }),
    };
  }

  canSeeInstalledApplications(
    authContext: WorkspaceAuthContext | undefined,
  ): Promise<boolean> {
    return this.settingPermissionsService.hasPermissionFlag({
      authContext,
      permissionFlag: PermissionFlagType.APPLICATIONS,
    });
  }

  async hasApplicationAddedFields({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<boolean> {
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    return isNonEmptyArray(
      flatFieldMetadataMaps.universalIdentifiersByApplicationId[applicationId],
    );
  }

  async findInstalledApplications({
    workspaceId,
    authContext,
    universalIdentifier,
  }: {
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
    universalIdentifier?: string;
  }): Promise<InstalledApplicationSummary[]> {
    const applications = isDefined(universalIdentifier)
      ? [
          await this.applicationService.findOneApplicationWithRelations({
            universalIdentifier,
            workspaceId,
          }),
        ].filter(isDefined)
      : await this.applicationService.findManyApplications(workspaceId);
    const { flatApplicationVariableMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationVariableMaps',
      ]);

    return Promise.all(
      applications.map((application) =>
        this.toInstalledApplicationSummary({
          application,
          workspaceId,
          authContext,
          flatApplicationVariableMaps,
        }),
      ),
    );
  }

  private async toInstalledApplicationSummary({
    application,
    workspaceId,
    authContext,
    flatApplicationVariableMaps,
  }: {
    application: ApplicationEntity;
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
    flatApplicationVariableMaps: FlatApplicationVariableMaps;
  }): Promise<InstalledApplicationSummary> {
    const flatApplicationVariables =
      await this.applicationVariableService.findFlatApplicationVariables({
        workspaceId,
        applicationId: application.id,
        flatApplicationVariableMaps,
      });

    const variables: InstalledApplicationVariableSummary[] =
      flatApplicationVariables
        .filter((variable) => !variable.isDeprecated)
        .map((variable) => {
          const isPerUser = variable.scope === 'USER';
          const displayValue =
            this.applicationVariableService.getDisplayValue(variable);
          const isSet = isNonEmptyString(displayValue);

          return {
            key: variable.key,
            label: variable.label ?? variable.key,
            description: variable.description || undefined,
            isSecret: variable.isSecret,
            isRequired: variable.isRequired,
            isPerUser,
            isSet: isPerUser ? undefined : isSet,
            value:
              isPerUser || variable.isSecret || !isSet
                ? undefined
                : displayValue,
          };
        });

    const registration = application.applicationRegistration;
    const variablesToConfigure = variables
      .filter((variable) => !variable.isPerUser && !variable.isSet)
      .map(({ key, label, isSecret, isRequired }) => ({
        key,
        label,
        isSecret,
        isRequired,
      }));

    return {
      id: application.id,
      universalIdentifier: application.universalIdentifier,
      name: application.name,
      description: application.description ?? undefined,
      author:
        getApplicationAuthorDisplayName(registration?.author) ?? undefined,
      logoUrl:
        buildApplicationLogoUrl({
          application,
          workspaceId,
          serverUrl: this.twentyConfigService.get('SERVER_URL'),
          frontBaseUrl: this.domainServerConfigService.getBaseUrl().toString(),
        }) ?? undefined,
      version: application.version ?? undefined,
      isReviewedByTwenty: registration?.isListed ?? false,
      hasMcpServers: isNonEmptyArray(registration?.manifest?.mcpServers),
      objects: (application.objects ?? []).map(
        ({ universalIdentifier, labelPlural }) => ({
          universalIdentifier,
          labelPlural,
        }),
      ),
      requestedCapabilities: application.grantedCapabilities ?? [],
      requestedIframeMediaPermissions:
        application.grantedIframeMediaPermissions ?? [],
      billsCredits: doesApplicationBillCredits(
        registration?.manifest?.application?.billing,
      ),
      billingPrices: (application.acceptedBillingPrices ?? [])
        .map(toApplicationBillingPriceDto)
        .map(({ amountCents, currency, per, freeQuantity }) => ({
          amountCents,
          currency,
          per,
          freeQuantity,
        })),
      ...toApplicationBillingOperationAmountsSummary(
        toApplicationBillingOperationAmountDtos({
          declaredOperations: application.billing?.operations ?? {},
          billingOperationAmounts: application.acceptedBillingOperationAmounts,
          shouldIncludeUndeclaredOperations: false,
          installedOperationNames: [],
        }),
      ),
      variablesToConfigure,
      canBeUninstalled: application.canBeUninstalled,
      isConfigured: variablesToConfigure.every(
        (variable) => !variable.isRequired,
      ),
      variables,
      settingsUrl: this.buildSettingsUrl({
        authContext,
        pathname: getSettingsPath(SettingsPath.ApplicationDetail, {
          applicationId: application.id,
        }),
      }),
    };
  }

  buildSettingsUrl({
    authContext,
    pathname,
  }: {
    authContext?: Pick<WorkspaceAuthContext, 'workspace'>;
    pathname: string;
  }): string | undefined {
    if (!isDefined(authContext)) {
      return undefined;
    }

    return this.workspaceDomainsService
      .buildWorkspaceURL({ workspace: authContext.workspace, pathname })
      .toString();
  }

  private isMcpServersEnabled(workspaceId: string): Promise<boolean> {
    return this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
      workspaceId,
    );
  }
}
