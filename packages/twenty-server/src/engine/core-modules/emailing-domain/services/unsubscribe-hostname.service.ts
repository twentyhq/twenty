/* @license Enterprise */
import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import {
  CustomHostnameException,
  CustomHostnameExceptionCode,
} from 'src/engine/core-modules/custom-hostname/exceptions/custom-hostname.exception';
import { RECIPIENT_LINKS_HOSTNAME_PREFIX } from 'src/engine/core-modules/emailing-domain/constants/recipient-links-hostname-prefix.constant';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type VerificationRecord } from 'src/engine/core-modules/emailing-domain/drivers/types/verifications-record.type';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { getRegisteredUnsubscribeHostnames } from 'src/engine/core-modules/emailing-domain/utils/get-registered-unsubscribe-hostnames.util';
import { CustomHostnameService } from 'src/engine/core-modules/custom-hostname/services/custom-hostname.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class UnsubscribeHostnameService {
  private readonly logger = new Logger(UnsubscribeHostnameService.name);

  constructor(
    @InjectWorkspaceScopedRepository(EmailingDomainEntity)
    private readonly emailingDomainRepository: WorkspaceScopedRepository<EmailingDomainEntity>,
    private readonly customHostnameService: CustomHostnameService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async provision(emailingDomain: EmailingDomainEntity): Promise<void> {
    if (isNonEmptyString(emailingDomain.unsubscribeHostnameId)) {
      return;
    }

    const hostname = this.buildHostname(emailingDomain.domain);

    const unsubscribeHostnameId = await this.registerOrAdoptHostname(hostname);

    await this.emailingDomainRepository.update(
      emailingDomain.workspaceId,
      { id: emailingDomain.id },
      {
        unsubscribeHostname: hostname,
        unsubscribeHostnameId,
        unsubscribeHostnameStatus: UnsubscribeHostnameStatus.PENDING,
      },
    );
  }

  private async registerOrAdoptHostname(hostname: string): Promise<string> {
    try {
      const createdHostname = await this.customHostnameService.registerHostname(
        { hostname },
      );

      return createdHostname.id;
    } catch (error) {
      if (
        error instanceof CustomHostnameException &&
        error.code === CustomHostnameExceptionCode.HOSTNAME_ALREADY_REGISTERED
      ) {
        const existingHostnameId =
          await this.customHostnameService.getHostnameId({ hostname });

        if (isNonEmptyString(existingHostnameId)) {
          return existingHostnameId;
        }
      }

      throw error;
    }
  }

  async refreshStatus(emailingDomain: EmailingDomainEntity): Promise<void> {
    if (!isNonEmptyString(emailingDomain.unsubscribeHostname)) {
      return;
    }

    const isWorking = await this.customHostnameService.isHostnameWorking({
      hostname: emailingDomain.unsubscribeHostname,
    });

    await this.emailingDomainRepository.update(
      emailingDomain.workspaceId,
      { id: emailingDomain.id },
      {
        unsubscribeHostnameStatus: isWorking
          ? UnsubscribeHostnameStatus.ACTIVE
          : UnsubscribeHostnameStatus.PENDING,
      },
    );
  }

  async deprovision(emailingDomain: EmailingDomainEntity): Promise<void> {
    if (!this.customHostnameService.isConfigured()) {
      return;
    }

    for (const unsubscribeHostname of getRegisteredUnsubscribeHostnames([
      emailingDomain,
    ])) {
      await this.customHostnameService.deleteHostnameSilently({
        hostname: unsubscribeHostname,
      });
    }
  }

  async deprovisionAllOrThrow(
    emailingDomains: EmailingDomainEntity[],
  ): Promise<void> {
    if (!this.customHostnameService.isConfigured()) {
      return;
    }

    for (const unsubscribeHostname of getRegisteredUnsubscribeHostnames(
      emailingDomains,
    )) {
      await this.customHostnameService.deleteHostnameIfExists({
        hostname: unsubscribeHostname,
      });
    }
  }

  async sync(
    workspaceId: string,
    emailingDomainId: string,
    { provision }: { provision: boolean },
  ): Promise<void> {
    try {
      if (!this.customHostnameService.isConfigured()) {
        await this.useServerHostname(workspaceId, emailingDomainId);

        return;
      }

      const emailingDomain = await this.emailingDomainRepository.findOneOrFail(
        workspaceId,
        { where: { id: emailingDomainId } },
      );

      if (provision) {
        await this.provision(emailingDomain);
      }

      await this.refreshStatus(
        await this.emailingDomainRepository.findOneOrFail(workspaceId, {
          where: { id: emailingDomainId },
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Failed to sync unsubscribe hostname for emailing domain ${emailingDomainId}: ${error}`,
      );
    }
  }

  async withDnsRecords(
    emailingDomain: EmailingDomainEntity,
  ): Promise<EmailingDomainEntity> {
    const unsubscribeRecords = await this.getDnsRecords(emailingDomain);

    if (unsubscribeRecords.length === 0) {
      return emailingDomain;
    }

    return {
      ...emailingDomain,
      verificationRecords: [
        ...(emailingDomain.verificationRecords ?? []),
        ...unsubscribeRecords,
      ],
    };
  }

  async getDnsRecords(
    emailingDomain: EmailingDomainEntity,
  ): Promise<VerificationRecord[]> {
    if (
      !this.customHostnameService.isConfigured() ||
      !isNonEmptyString(emailingDomain.unsubscribeHostname)
    ) {
      return [];
    }

    try {
      const hostnameWithRecords =
        await this.customHostnameService.getHostnameWithRecords({
          hostname: emailingDomain.unsubscribeHostname,
        });

      if (!isDefined(hostnameWithRecords)) {
        return [];
      }

      return hostnameWithRecords.records.map((record) => ({
        type: 'CNAME' as const,
        key: record.key,
        value: record.value,
        status: record.status,
      }));
    } catch (error) {
      this.logger.warn(
        `Failed to read unsubscribe DNS records for ${emailingDomain.unsubscribeHostname}: ${error}`,
      );

      return [];
    }
  }

  private async useServerHostname(
    workspaceId: string,
    emailingDomainId: string,
  ): Promise<void> {
    const serverUrl = new URL(this.twentyConfigService.get('SERVER_URL'));

    if (serverUrl.protocol !== 'https:') {
      return;
    }

    await this.emailingDomainRepository.update(
      workspaceId,
      { id: emailingDomainId },
      {
        unsubscribeHostname: serverUrl.host,
        unsubscribeHostnameId: null,
        unsubscribeHostnameStatus: UnsubscribeHostnameStatus.ACTIVE,
      },
    );
  }

  private buildHostname(domain: string): string {
    return `${RECIPIENT_LINKS_HOSTNAME_PREFIX}.${domain}`;
  }
}
