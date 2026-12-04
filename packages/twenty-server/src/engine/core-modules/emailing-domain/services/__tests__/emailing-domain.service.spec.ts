import { Not, type Repository } from 'typeorm';

import { type DnsManagerService } from 'src/engine/core-modules/dns-manager/services/dns-manager.service';
import { type EmailingDomainDriverFactory } from 'src/engine/core-modules/emailing-domain/drivers/emailing-domain-driver.factory';
import { type EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { type DmarcRecordService } from 'src/engine/core-modules/emailing-domain/services/dmarc-record.service';
import { EmailingDomainService } from 'src/engine/core-modules/emailing-domain/services/emailing-domain.service';
import { UnsubscribeHostnameService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-hostname.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

describe('EmailingDomainService.cleanupEmailingDomainsForWorkspace', () => {
  const buildService = ({
    isHostnameUsedByAnotherWorkspace = false,
    deleteHostnameIfExists = jest.fn().mockResolvedValue(undefined),
  }: {
    isHostnameUsedByAnotherWorkspace?: boolean;
    deleteHostnameIfExists?: jest.Mock;
  } = {}) => {
    const emailingDomainDriver = {
      cleanupDomain: jest.fn().mockResolvedValue(undefined),
      deprovisionWorkspace: jest.fn().mockResolvedValue(undefined),
    };
    const globalEmailingDomainRepository = {
      exists: jest.fn().mockResolvedValue(isHostnameUsedByAnotherWorkspace),
    };
    const dnsManagerService = {
      isConfigured: () => true,
      deleteHostnameIfExists,
    };

    const unsubscribeHostnameService = new UnsubscribeHostnameService(
      {} as WorkspaceScopedRepository<EmailingDomainEntity>,
      dnsManagerService as unknown as DnsManagerService,
      {} as TwentyConfigService,
    );

    const service = new EmailingDomainService(
      {} as WorkspaceScopedRepository<EmailingDomainEntity>,
      globalEmailingDomainRepository as unknown as Repository<EmailingDomainEntity>,
      {
        getCurrentDriver: () => emailingDomainDriver,
      } as unknown as EmailingDomainDriverFactory,
      unsubscribeHostnameService,
      {} as DmarcRecordService,
      {} as WorkspaceOrmManager,
    );

    return {
      service,
      emailingDomainDriver,
      globalEmailingDomainRepository,
      deleteHostnameIfExists,
    };
  };

  const cleanupArgs = {
    workspaceId: 'workspace-id',
    domains: ['acme.com'],
    unsubscribeHostnames: ['links.acme.com'],
  };

  it('deletes the unsubscribe hostnames of the deleted workspace', async () => {
    const {
      service,
      emailingDomainDriver,
      globalEmailingDomainRepository,
      deleteHostnameIfExists,
    } = buildService();

    await service.cleanupEmailingDomainsForWorkspace(cleanupArgs);

    expect(emailingDomainDriver.cleanupDomain).toHaveBeenCalledTimes(1);
    expect(emailingDomainDriver.cleanupDomain).toHaveBeenCalledWith({
      domain: 'acme.com',
      workspaceId: 'workspace-id',
    });
    expect(globalEmailingDomainRepository.exists).toHaveBeenCalledTimes(1);
    expect(globalEmailingDomainRepository.exists).toHaveBeenCalledWith({
      where: {
        unsubscribeHostname: 'links.acme.com',
        workspaceId: Not('workspace-id'),
      },
    });
    expect(deleteHostnameIfExists).toHaveBeenCalledTimes(1);
    expect(deleteHostnameIfExists).toHaveBeenCalledWith('links.acme.com');
    expect(emailingDomainDriver.deprovisionWorkspace).toHaveBeenCalledTimes(1);
    expect(emailingDomainDriver.deprovisionWorkspace).toHaveBeenCalledWith(
      'workspace-id',
    );
  });

  it('keeps a hostname that another workspace uses again', async () => {
    const { service, deleteHostnameIfExists } = buildService({
      isHostnameUsedByAnotherWorkspace: true,
    });

    await service.cleanupEmailingDomainsForWorkspace(cleanupArgs);

    expect(deleteHostnameIfExists).not.toHaveBeenCalled();
  });

  it('fails the cleanup when the hostname cannot be deleted', async () => {
    const { service, emailingDomainDriver, deleteHostnameIfExists } =
      buildService({
        deleteHostnameIfExists: jest
          .fn()
          .mockRejectedValue(new Error('Cloudflare unavailable')),
      });

    await expect(
      service.cleanupEmailingDomainsForWorkspace(cleanupArgs),
    ).rejects.toThrow('Failed to clean up one or more emailing domains');
    expect(deleteHostnameIfExists).toHaveBeenCalledTimes(1);
    expect(deleteHostnameIfExists).toHaveBeenCalledWith('links.acme.com');
    expect(emailingDomainDriver.deprovisionWorkspace).toHaveBeenCalledTimes(1);
    expect(emailingDomainDriver.deprovisionWorkspace).toHaveBeenCalledWith(
      'workspace-id',
    );
  });
});
