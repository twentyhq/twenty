import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { type Request } from 'express';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { Not, Repository } from 'typeorm';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { buildUrlWithPathnameAndSearchParams } from 'src/engine/core-modules/domain/domain-server-config/utils/build-url-with-pathname-and-search-params.util';
import { WorkspaceDomainConfig } from 'src/engine/core-modules/domain/workspace-domains/types/workspace-domain-config.type';
import { PublicDomainEntity } from 'src/engine/core-modules/public-domain/public-domain.entity';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceNotFoundDefaultError } from 'src/engine/core-modules/workspace/workspace.exception';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

@Injectable()
export class WorkspaceDomainsService {
  constructor(
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly twentyConfigService: TwentyConfigService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    // Request routing resolves workspace via the public domain registry.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(PublicDomainEntity)
    private readonly publicDomainRepository: Repository<PublicDomainEntity>,
  ) {}

  buildWorkspaceURL({
    workspace,
    pathname,
    searchParams,
    hash,
  }: {
    workspace: WorkspaceDomainConfig;
    pathname?: string;
    searchParams?: Record<string, string | number | boolean>;
    hash?: string;
  }) {
    const workspaceUrls = this.getWorkspaceUrls(workspace);

    const url = buildUrlWithPathnameAndSearchParams({
      baseUrl: new URL(workspaceUrls.customUrl ?? workspaceUrls.subdomainUrl),
      pathname,
      searchParams,
      hash,
    });

    return url;
  }

  findWorkspaceHostUrl({
    request,
    workspace,
  }: {
    request: Request;
    workspace: WorkspaceDomainConfig;
  }): string | null {
    const serverUrl = new URL(this.twentyConfigService.get('SERVER_URL'));

    if (request.get('host') !== serverUrl.host) {
      return null;
    }

    const workspaceHostUrl = this.buildWorkspaceURL({
      workspace,
      pathname: request.path,
      searchParams: Object.fromEntries(
        new URL(request.originalUrl, serverUrl).searchParams,
      ),
    });

    return workspaceHostUrl.host === serverUrl.host
      ? null
      : workspaceHostUrl.toString();
  }

  computeWorkspaceRedirectErrorUrl({
    errorMessage,
    workspace,
    pathname,
    searchParams,
    hash,
  }: {
    errorMessage: string;
    workspace: WorkspaceDomainConfig;
    pathname: string;
    searchParams?: Record<string, string>;
    hash?: string;
  }) {
    const url = this.buildWorkspaceURL({
      workspace,
      pathname,
      searchParams: { ...searchParams, errorMessage },
      hash,
    });

    return url.toString();
  }

  private async getDefaultWorkspace() {
    if (this.twentyConfigService.get('IS_MULTIWORKSPACE_ENABLED')) {
      throw new Error(
        'Default workspace does not exist when multi-workspace is enabled',
      );
    }

    const workspaces = await this.workspaceRepository.find({
      where: { activationStatus: Not(WorkspaceActivationStatus.PRE_CREATED) },
      order: {
        createdAt: 'DESC',
      },
      relations: ['workspaceSsoIdentityProviders'],
    });

    if (workspaces.length > 1) {
      Logger.warn(
        `${workspaces.length} workspaces found in database. In single-workspace mode, there should be only one workspace. The Apple seed workspace will be used as fallback if present.`,
      );
    }

    const foundWorkspace =
      workspaces.find(
        (workspace) => workspace.id === SEED_APPLE_WORKSPACE_ID,
      ) ?? workspaces[0];

    assertIsDefinedOrThrow(foundWorkspace, WorkspaceNotFoundDefaultError);

    return foundWorkspace;
  }

  private isRegistrablePublicDomain(
    customDomain: string | null,
  ): customDomain is string {
    return (
      isDefined(customDomain) &&
      !this.domainServerConfigService.isInstanceHostname(customDomain)
    );
  }

  private getUsablePublicDomainWhere() {
    return this.domainServerConfigService.isPublicDomainValidationEnforced()
      ? { isValidated: true }
      : {};
  }

  private findUsablePublicDomain(domain: string) {
    return this.publicDomainRepository.findOne({
      where: { domain, ...this.getUsablePublicDomainWhere() },
      relations: ['workspace', 'workspace.workspaceSsoIdentityProviders'],
    });
  }

  async getWorkspaceByOriginOrDefaultWorkspace(origin: string) {
    const { workspace } = await this.resolveWorkspaceAndPublicDomain(origin);

    return workspace;
  }

  async resolveWorkspaceAndPublicDomain(origin: string): Promise<{
    workspace: WorkspaceEntity | undefined;
    publicDomain: PublicDomainEntity | null;
    isPublicDomain: boolean;
  }> {
    const { subdomain, customDomain, isUnderPublicDomainUrl } =
      this.domainServerConfigService.getSubdomainAndCustomDomainFromUrl(origin);

    if (!this.twentyConfigService.get('IS_MULTIWORKSPACE_ENABLED')) {
      // Still resolve the public domain so route triggers can scope by application.
      const publicDomain = this.isRegistrablePublicDomain(customDomain)
        ? await this.findUsablePublicDomain(customDomain)
        : null;

      return {
        workspace: await this.getDefaultWorkspace(),
        publicDomain: publicDomain ?? null,
        isPublicDomain: isUnderPublicDomainUrl || isDefined(publicDomain),
      };
    }

    if (isUnderPublicDomainUrl) {
      const workspaceFromSubdomain = isDefined(subdomain)
        ? ((await this.workspaceRepository.findOne({
            where: { subdomain },
            relations: ['workspaceSsoIdentityProviders'],
          })) ?? undefined)
        : undefined;

      return {
        workspace: workspaceFromSubdomain,
        publicDomain: null,
        isPublicDomain: true,
      };
    }

    if (!customDomain && !subdomain) {
      return {
        workspace: undefined,
        publicDomain: null,
        isPublicDomain: false,
      };
    }

    const where = isDefined(customDomain) ? { customDomain } : { subdomain };

    const workspaceFromCustomDomainOrSubdomain =
      (await this.workspaceRepository.findOne({
        where,
        relations: ['workspaceSsoIdentityProviders'],
      })) ?? undefined;

    if (
      isDefined(workspaceFromCustomDomainOrSubdomain) ||
      !isDefined(customDomain)
    ) {
      return {
        workspace: workspaceFromCustomDomainOrSubdomain,
        publicDomain: null,
        isPublicDomain: false,
      };
    }

    const publicDomain = this.isRegistrablePublicDomain(customDomain)
      ? await this.findUsablePublicDomain(customDomain)
      : null;

    return {
      workspace: publicDomain?.workspace ?? undefined,
      publicDomain: publicDomain ?? null,
      isPublicDomain: isDefined(publicDomain),
    };
  }

  async hasUnvalidatedPublicDomain(origin: string): Promise<boolean> {
    const { customDomain } =
      this.domainServerConfigService.getSubdomainAndCustomDomainFromUrl(origin);

    if (
      !this.domainServerConfigService.isPublicDomainValidationEnforced() ||
      !this.isRegistrablePublicDomain(customDomain)
    ) {
      return false;
    }

    return this.publicDomainRepository.exists({
      where: { domain: customDomain, isValidated: false },
    });
  }

  async buildApplicationFunctionsBaseUrl({
    workspace,
    flatApplication,
  }: {
    workspace: Pick<WorkspaceEntity, 'id' | 'subdomain'>;
    flatApplication: Pick<FlatApplication, 'id' | 'primaryPublicDomainId'>;
  }): Promise<string | undefined> {
    const usablePublicDomains = await this.publicDomainRepository.find({
      where: {
        workspaceId: workspace.id,
        applicationId: flatApplication.id,
        ...this.getUsablePublicDomainWhere(),
      },
      order: { createdAt: 'ASC' },
    });

    const routablePublicDomains = usablePublicDomains.filter(
      ({ domain }) =>
        !this.domainServerConfigService.isInstanceHostname(domain),
    );

    const functionsPublicDomain =
      routablePublicDomains.find(
        ({ id }) => id === flatApplication.primaryPublicDomainId,
      ) ?? routablePublicDomains[0];

    return this.buildPublicFunctionBaseUrl({
      workspace,
      primaryPublicDomain: functionsPublicDomain?.domain,
    });
  }

  buildPublicFunctionBaseUrl({
    workspace,
    primaryPublicDomain,
  }: {
    workspace: Pick<WorkspaceEntity, 'subdomain'>;
    primaryPublicDomain?: string | null;
  }): string | undefined {
    if (isNonEmptyString(primaryPublicDomain)) {
      return `https://${primaryPublicDomain}`;
    }

    const publicBaseHostname =
      this.domainServerConfigService.getPublicBaseHostnameOrUndefined();

    if (!isNonEmptyString(publicBaseHostname)) {
      return undefined;
    }

    const url = this.domainServerConfigService.getPublicDomainUrl();

    url.hostname = `${workspace.subdomain}.${publicBaseHostname}`;

    return url.origin;
  }

  buildPublicFunctionUrl({
    workspace,
    path,
  }: {
    workspace: Pick<WorkspaceEntity, 'subdomain'>;
    path: string;
  }): string | undefined {
    const baseUrl = this.buildPublicFunctionBaseUrl({ workspace });

    if (!isDefined(baseUrl)) {
      return undefined;
    }

    return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  private getCustomWorkspaceUrl(customDomain: string) {
    const url = this.domainServerConfigService.getFrontUrl();

    url.hostname = customDomain;

    return url.toString();
  }

  private getTwentyWorkspaceUrl(subdomain: string) {
    const url = this.domainServerConfigService.getFrontUrl();

    url.hostname = this.twentyConfigService.get('IS_MULTIWORKSPACE_ENABLED')
      ? `${subdomain}.${url.hostname}`
      : url.hostname;

    return url.toString();
  }

  getSubdomainAndCustomDomainFromWorkspaceFallbackOnDefaultSubdomain(
    workspace?: WorkspaceDomainConfig | null,
  ) {
    if (!workspace) {
      return {
        subdomain: this.twentyConfigService.get('DEFAULT_SUBDOMAIN'),
        customDomain: null,
        isCustomDomainEnabled: false,
      };
    }

    if (!workspace.isCustomDomainEnabled) {
      return {
        subdomain: workspace.subdomain,
        customDomain: null,
        isCustomDomainEnabled: false,
      };
    }

    return workspace;
  }

  getWorkspaceUrls({
    subdomain,
    customDomain,
    isCustomDomainEnabled,
  }: WorkspaceDomainConfig) {
    return {
      customUrl:
        isCustomDomainEnabled && customDomain
          ? this.getCustomWorkspaceUrl(customDomain)
          : undefined,
      subdomainUrl: this.getTwentyWorkspaceUrl(subdomain),
    };
  }

  async findByCustomDomain(customDomain: string) {
    return this.workspaceRepository.findOne({ where: { customDomain } });
  }
}
