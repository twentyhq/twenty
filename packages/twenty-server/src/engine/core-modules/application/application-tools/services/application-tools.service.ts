import { Injectable } from '@nestjs/common';

import { normalizeLegacyCompliantRoleManifest } from 'twenty-shared/application';
import { FeatureFlagKey, SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { ApplicationBillingPriceService } from 'src/engine/core-modules/application/application-billing-price/application-billing-price.service';
import { MarketplaceAppDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app.dto';
import { MarketplaceQueryService } from 'src/engine/core-modules/application/application-marketplace/marketplace-query.service';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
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
import { toApplicationBillingPriceDto } from 'src/engine/core-modules/application/utils/to-application-billing-price-dto.util';
import { toApplicationCapabilities } from 'src/engine/core-modules/application/utils/to-application-capabilities.util';
import { toIframeMediaPermissions } from 'src/engine/core-modules/application/utils/to-iframe-media-permissions.util';
import { toManifestBillingPriceDtos } from 'src/engine/core-modules/application/utils/to-manifest-billing-price-dtos.util';
import { getApplicationAuthorDisplayName } from 'src/engine/core-modules/application/application-registration/utils/get-application-author-display-name.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

export type MarketplaceKind = 'application' | 'mcpServer' | 'all';

@Injectable()
export class ApplicationToolsService {
  constructor(
    private readonly marketplaceQueryService: MarketplaceQueryService,
    private readonly applicationService: ApplicationService,
    private readonly applicationVariableService: ApplicationVariableEntityService,
    private readonly applicationBillingPriceService: ApplicationBillingPriceService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  // Only apps Twenty reviewed and listed reach the AI: an unlisted package is
  // whatever its author uploaded, and a prompt must never be enough to run it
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
  }): Promise<
    | { app: MarketplaceAppDTO; registration: ApplicationRegistrationEntity }
    | undefined
  > {
    const [app] = await this.marketplaceQueryService.findManyMarketplaceApps({
      universalIdentifiers: [universalIdentifier],
      isListed: true,
      shouldIncludeMcpServerApplications:
        await this.isMcpServersEnabled(workspaceId),
    });

    if (!isDefined(app)) {
      return undefined;
    }

    const registration =
      await this.marketplaceQueryService.findRegistrationByUniversalIdentifier(
        universalIdentifier,
      );

    return registration.isListed ? { app, registration } : undefined;
  }

  toMarketplaceApplicationSummary({
    app,
    registration,
    authContext,
  }: {
    app: MarketplaceAppDTO;
    registration: ApplicationRegistrationEntity;
    authContext?: WorkspaceAuthContext;
  }): ApplicationToolSummary {
    const manifest = registration.manifest;
    const defaultRoleUniversalIdentifier =
      manifest?.application?.defaultRoleUniversalIdentifier;
    const defaultRole = manifest?.roles?.find(
      (role) => role.universalIdentifier === defaultRoleUniversalIdentifier,
    );
    const applicationVariables = manifest?.application?.applicationVariables;

    return {
      universalIdentifier: registration.universalIdentifier,
      name: app.name,
      description: app.description || undefined,
      author:
        getApplicationAuthorDisplayName(
          registration.author ?? manifest?.application?.author,
        ) ?? undefined,
      logoUrl: app.logoUrl,
      version: registration.latestAvailableVersion ?? undefined,
      isReviewedByTwenty: registration.isListed,
      hasMcpServers: app.hasMcpServers,
      role: isDefined(defaultRole)
        ? normalizeLegacyCompliantRoleManifest({
            role: defaultRole,
            applicationUniversalIdentifier: registration.universalIdentifier,
          })
        : undefined,
      objects: (manifest?.objects ?? []).map(
        ({ universalIdentifier, labelPlural }) => ({
          universalIdentifier,
          labelPlural,
        }),
      ),
      requestedCapabilities: toApplicationCapabilities(
        manifest?.application?.requestedCapabilities,
      ),
      requestedIframeMediaPermissions: toIframeMediaPermissions(
        manifest?.application?.requestedIframeMediaPermissions,
      ),
      billsCredits: doesApplicationBillCredits(manifest?.application?.billing),
      billingPrices:
        this.applicationBillingPriceService.shouldShowApplicationPrices()
          ? toManifestBillingPriceDtos(manifest?.application?.billing).map(
              ({ amountCents, currency, per }) => ({
                amountCents,
                currency,
                per,
              }),
            )
          : [],
      pricingDescription:
        registration.pricingDescription ??
        manifest?.application?.billing?.description ??
        undefined,
      variablesToConfigure: Object.entries(applicationVariables ?? {})
        .filter(
          ([, variable]) =>
            variable.scope !== 'USER' && variable.isDeprecated !== true,
        )
        .map(([key, variable]) => ({
          key,
          label: variable.label ?? key,
          isSecret: variable.isSecret === true,
          isRequired: variable.isRequired === true,
        })),
      settingsUrl: this.buildSettingsUrl({
        authContext,
        pathname: getSettingsPath(SettingsPath.AvailableApplicationDetail, {
          availableApplicationId: registration.universalIdentifier,
        }),
      }),
    };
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

    return Promise.all(
      applications.map((application) =>
        this.toInstalledApplicationSummary({
          application,
          workspaceId,
          authContext,
        }),
      ),
    );
  }

  private async toInstalledApplicationSummary({
    application,
    workspaceId,
    authContext,
  }: {
    application: ApplicationEntity;
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<InstalledApplicationSummary> {
    const flatApplicationVariables =
      await this.applicationVariableService.findFlatApplicationVariables({
        workspaceId,
        applicationId: application.id,
      });

    const variables: InstalledApplicationVariableSummary[] =
      flatApplicationVariables
        .filter((variable) => variable.isDeprecated !== true)
        .map((variable) => {
          const displayValue =
            this.applicationVariableService.getDisplayValue(variable);
          const isSet = displayValue !== '';

          return {
            key: variable.key,
            label: variable.label ?? variable.key,
            description: variable.description || undefined,
            isSecret: variable.isSecret,
            isRequired: variable.isRequired,
            isSet,
            isPerUser: variable.scope === 'USER',
            ...(variable.isSecret || !isSet ? {} : { value: displayValue }),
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
        .map(({ amountCents, currency, per }) => ({
          amountCents,
          currency,
          per,
        })),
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
    authContext?: WorkspaceAuthContext;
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
