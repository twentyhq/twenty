import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { DnsManagerService } from 'src/engine/core-modules/dns-manager/services/dns-manager.service';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { PublicDomainDTO } from 'src/engine/core-modules/public-domain/dtos/public-domain.dto';
import { PublicDomainEntity } from 'src/engine/core-modules/public-domain/public-domain.entity';
import {
  PublicDomainException,
  PublicDomainExceptionCode,
} from 'src/engine/core-modules/public-domain/public-domain.exception';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { DomainValidRecords } from 'src/engine/core-modules/dns-manager/dtos/domain-valid-records';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
@Injectable()
export class PublicDomainService {
  constructor(
    private readonly dnsManagerService: DnsManagerService,
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly applicationService: ApplicationService,
    @InjectWorkspaceScopedRepository(PublicDomainEntity)
    private readonly publicDomainRepository: WorkspaceScopedRepository<PublicDomainEntity>,
    // Hostname-to-workspace resolution at request-routing time, before workspace context exists.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(PublicDomainEntity)
    private readonly publicDomainRepositoryUnscoped: Repository<PublicDomainEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
  ) {}

  async deletePublicDomain({
    domain,
    workspace,
  }: {
    domain: string;
    workspace: WorkspaceEntity;
  }): Promise<void> {
    const formattedDomain = domain.trim().toLowerCase();

    const publicDomain = await this.publicDomainRepository.findOne(
      workspace.id,
      { where: { domain: formattedDomain } },
    );

    if (!isDefined(publicDomain)) {
      throw new PublicDomainException(
        'Public domain not found',
        PublicDomainExceptionCode.PUBLIC_DOMAIN_NOT_FOUND,
      );
    }

    await this.dnsManagerService.deleteHostnameSilently(formattedDomain, {
      isPublicDomain: true,
    });

    await this.unsetApplicationPrimaryPublicDomainIfMatching({
      publicDomain,
      workspaceId: workspace.id,
    });

    await this.publicDomainRepository.delete(workspace.id, {
      id: publicDomain.id,
    });
  }

  private async unsetApplicationPrimaryPublicDomainIfMatching({
    publicDomain,
    workspaceId,
  }: {
    publicDomain: PublicDomainEntity;
    workspaceId: string;
  }): Promise<void> {
    const applicationUsingPublicDomainAsPrimary =
      await this.applicationRepository.findOneBy(workspaceId, {
        id: publicDomain.applicationId,
        primaryPublicDomainId: publicDomain.id,
      });

    if (!isDefined(applicationUsingPublicDomainAsPrimary)) {
      return;
    }

    await this.applicationService.update(publicDomain.applicationId, {
      workspaceId,
      primaryPublicDomainId: null,
    });
  }

  async createPublicDomain({
    domain,
    workspace,
    applicationId,
  }: {
    domain: string;
    workspace: WorkspaceEntity;
    applicationId: string;
  }): Promise<PublicDomainDTO> {
    const formattedDomain = domain.trim().toLowerCase();

    if (this.domainServerConfigService.isInstanceHostname(formattedDomain)) {
      throw new PublicDomainException(
        'Domain is used by this instance',
        PublicDomainExceptionCode.DOMAIN_USED_BY_INSTANCE,
      );
    }

    const [workspaceWithCustomDomain, existingPublicDomain, application] =
      await Promise.all([
        this.workspaceRepository.findOneBy({ customDomain: formattedDomain }),
        this.publicDomainRepository.findOne(workspace.id, {
          where: { domain: formattedDomain },
        }),
        this.applicationRepository.findOneBy(workspace.id, {
          id: applicationId,
        }),
      ]);

    if (isDefined(workspaceWithCustomDomain)) {
      throw new PublicDomainException(
        'Domain already used for workspace custom domain',
        PublicDomainExceptionCode.DOMAIN_ALREADY_REGISTERED_AS_CUSTOM_DOMAIN,
        {
          userFriendlyMessage: msg`Domain already used for workspace custom domain`,
        },
      );
    }

    if (isDefined(existingPublicDomain)) {
      throw new PublicDomainException(
        'Public domain already registered',
        PublicDomainExceptionCode.PUBLIC_DOMAIN_ALREADY_REGISTERED,
        {
          userFriendlyMessage: msg`Public domain already registered`,
        },
      );
    }

    if (!isDefined(application)) {
      throw new PublicDomainException(
        'Application not found in this workspace',
        PublicDomainExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    await this.dnsManagerService.registerHostname(formattedDomain, {
      isPublicDomain: true,
    });

    try {
      return await this.publicDomainRepository.insertAndReturnOne(
        workspace.id,
        { domain: formattedDomain, applicationId },
      );
    } catch (error) {
      await this.dnsManagerService.deleteHostnameSilently(formattedDomain, {
        isPublicDomain: true,
      });

      throw error;
    }
  }

  async setApplicationPrimaryPublicDomain({
    workspace,
    applicationId,
    publicDomainId,
  }: {
    workspace: WorkspaceEntity;
    applicationId: string;
    publicDomainId: string;
  }): Promise<PublicDomainDTO> {
    const publicDomain = await this.publicDomainRepository.findOne(
      workspace.id,
      { where: { id: publicDomainId, applicationId } },
    );

    if (!isDefined(publicDomain)) {
      throw new PublicDomainException(
        'Public domain not found for this application',
        PublicDomainExceptionCode.PUBLIC_DOMAIN_NOT_FOUND,
      );
    }

    if (
      this.domainServerConfigService.isPublicDomainValidationEnforced() &&
      !publicDomain.isValidated
    ) {
      throw new PublicDomainException(
        'Public domain is not validated',
        PublicDomainExceptionCode.PUBLIC_DOMAIN_NOT_VALIDATED,
      );
    }

    await this.applicationService.update(applicationId, {
      workspaceId: workspace.id,
      primaryPublicDomainId: publicDomain.id,
    });

    return publicDomain;
  }

  async checkPublicDomainValidRecords(
    publicDomain: PublicDomainEntity,
    domainValidRecords?: DomainValidRecords,
  ): Promise<DomainValidRecords | undefined> {
    const publicDomainWithRecords =
      domainValidRecords ??
      (await this.dnsManagerService.getHostnameWithRecords(
        publicDomain.domain,
        {
          isPublicDomain: true,
        },
      ));

    if (!publicDomainWithRecords) {
      return;
    }

    const isCustomDomainWorking =
      await this.dnsManagerService.isHostnameWorking(publicDomain.domain, {
        isPublicDomain: true,
      });

    if (publicDomain.isValidated !== isCustomDomainWorking) {
      await this.publicDomainRepository.update(
        publicDomain.workspaceId,
        { id: publicDomain.id },
        { isValidated: isCustomDomainWorking },
      );
    }

    return publicDomainWithRecords;
  }

  async findByDomain(domain: string) {
    return this.publicDomainRepositoryUnscoped.findOne({ where: { domain } });
  }
}
