import { type Repository } from 'typeorm';

import { type EmailingDomainDriverFactory } from 'src/engine/core-modules/emailing-domain/drivers/emailing-domain-driver.factory';
import { type EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { type DmarcRecordService } from 'src/engine/core-modules/emailing-domain/services/dmarc-record.service';
import { EmailingDomainService } from 'src/engine/core-modules/emailing-domain/services/emailing-domain.service';
import { type UnsubscribeHostnameService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-hostname.service';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

describe('EmailingDomainService.cleanupEmailingDomainsForWorkspace', () => {
  const buildService = () => {
    const emailingDomainDriver = {
      cleanupDomain: jest.fn().mockResolvedValue(undefined),
      deprovisionWorkspace: jest.fn().mockResolvedValue(undefined),
    };
    const unsubscribeHostnameService = {
      deprovision: jest.fn().mockResolvedValue(undefined),
    };

    const service = new EmailingDomainService(
      {} as WorkspaceScopedRepository<EmailingDomainEntity>,
      {} as Repository<EmailingDomainEntity>,
      {
        getCurrentDriver: () => emailingDomainDriver,
      } as unknown as EmailingDomainDriverFactory,
      unsubscribeHostnameService as unknown as UnsubscribeHostnameService,
      {} as DmarcRecordService,
      {} as WorkspaceOrmManager,
    );

    return { service, emailingDomainDriver, unsubscribeHostnameService };
  };

  it('deprovisions the unsubscribe hostnames of the deleted workspace', async () => {
    const { service, emailingDomainDriver, unsubscribeHostnameService } =
      buildService();

    await service.cleanupEmailingDomainsForWorkspace({
      workspaceId: 'workspace-id',
      domains: ['acme.com'],
      unsubscribeHostnames: ['links.acme.com'],
    });

    expect(emailingDomainDriver.cleanupDomain).toHaveBeenCalledWith({
      domain: 'acme.com',
      workspaceId: 'workspace-id',
    });
    expect(unsubscribeHostnameService.deprovision).toHaveBeenCalledWith(
      'links.acme.com',
    );
    expect(emailingDomainDriver.deprovisionWorkspace).toHaveBeenCalledWith(
      'workspace-id',
    );
  });

  it('reports a failure when a hostname cannot be deprovisioned', async () => {
    const { service, emailingDomainDriver, unsubscribeHostnameService } =
      buildService();

    unsubscribeHostnameService.deprovision.mockRejectedValue(
      new Error('Cloudflare unavailable'),
    );

    await expect(
      service.cleanupEmailingDomainsForWorkspace({
        workspaceId: 'workspace-id',
        domains: ['acme.com'],
        unsubscribeHostnames: ['links.acme.com'],
      }),
    ).rejects.toThrow('Failed to clean up one or more emailing domains');
    expect(emailingDomainDriver.deprovisionWorkspace).toHaveBeenCalled();
  });
});
