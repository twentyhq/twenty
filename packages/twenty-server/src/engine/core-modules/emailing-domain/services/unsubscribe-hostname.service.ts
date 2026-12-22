/* @license Enterprise */
import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { IsNull } from 'typeorm';

import { CustomHostnameService } from 'src/engine/core-modules/custom-hostname/services/custom-hostname.service';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';
import { RECIPIENT_LINKS_HOSTNAME_PREFIX } from 'src/engine/core-modules/emailing-domain/constants/recipient-links-hostname-prefix.constant';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type VerificationRecord } from 'src/engine/core-modules/emailing-domain/drivers/types/verifications-record.type';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';
import { areCnameRecordsPublished } from 'src/engine/core-modules/emailing-domain/utils/are-cname-records-published.util';
import { computeUnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/utils/compute-unsubscribe-hostname-status.util';
import { getRegisteredUnsubscribeHostnames } from 'src/engine/core-modules/emailing-domain/utils/get-registered-unsubscribe-hostnames.util';
import { shouldRepairUnsubscribeHostname } from 'src/engine/core-modules/emailing-domain/utils/should-repair-unsubscribe-hostname.util';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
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
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  getHostname(
    emailingDomain: Pick<
      EmailingDomainEntity,
      'domain' | 'unsubscribeHostname' | 'unsubscribeHostnameId'
    >,
  ): string {
    const hostname =
      isNonEmptyString(emailingDomain.unsubscribeHostnameId) &&
      isNonEmptyString(emailingDomain.unsubscribeHostname)
        ? emailingDomain.unsubscribeHostname
        : `${RECIPIENT_LINKS_HOSTNAME_PREFIX}.${emailingDomain.domain}`;

    return hostname.toLowerCase();
  }

  async planReconciliation({
    emailingDomain,
    customHostname,
    isUserTriggered,
    isDailyRetryHour,
  }: {
    emailingDomain: EmailingDomainEntity;
    customHostname: CustomHostname | undefined;
    isUserTriggered: boolean;
    isDailyRetryHour: boolean;
  }): Promise<UnsubscribeHostnameReconciliation> {
    const status = computeUnsubscribeHostnameStatus({
      customHostname,
      previousStatus: emailingDomain.unsubscribeHostnameStatus,
    });

    const shouldRepair = await shouldRepairUnsubscribeHostname({
      status,
      customHostname,
      isUserTriggered,
      isDailyRetryHour,
      areCnameRecordsPublished: async () =>
        isDefined(customHostname) &&
        areCnameRecordsPublished(
          this.customHostnameService
            .getCnameRecords({ customHostname })
            .map(({ key, value }) => ({ type: 'CNAME', key, value })),
        ),
    });

    return { emailingDomain, customHostname, status, shouldRepair };
  }

  async applyReconciliation({
    emailingDomain,
    customHostname,
    status,
    shouldRepair,
  }: UnsubscribeHostnameReconciliation): Promise<void> {
    await this.saveStatus({ emailingDomain, customHostname, status });

    if (!shouldRepair) {
      return;
    }

    const hostname = this.getHostname(emailingDomain);

    const unsubscribeHostnameId =
      await this.customHostnameService.repairHostname({ hostname });

    await this.emailingDomainRepository.update(
      emailingDomain.workspaceId,
      { id: emailingDomain.id },
      { unsubscribeHostname: hostname, unsubscribeHostnameId },
    );
  }

  private async saveStatus({
    emailingDomain,
    customHostname,
    status,
  }: Omit<UnsubscribeHostnameReconciliation, 'shouldRepair'>): Promise<void> {
    const unsubscribeHostnameId =
      customHostname?.id ?? emailingDomain.unsubscribeHostnameId;

    if (
      status === emailingDomain.unsubscribeHostnameStatus &&
      unsubscribeHostnameId === emailingDomain.unsubscribeHostnameId
    ) {
      return;
    }

    // Matching on the status read keeps an hourly sweep from overwriting a fresher click.
    await this.emailingDomainRepository.update(
      emailingDomain.workspaceId,
      {
        id: emailingDomain.id,
        unsubscribeHostnameStatus:
          emailingDomain.unsubscribeHostnameStatus ?? IsNull(),
      },
      {
        unsubscribeHostname: isNonEmptyString(unsubscribeHostnameId)
          ? this.getHostname(emailingDomain)
          : null,
        unsubscribeHostnameId,
        unsubscribeHostnameStatus: status,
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

  async sync({
    workspaceId,
    emailingDomainId,
  }: {
    workspaceId: string;
    emailingDomainId: string;
  }): Promise<void> {
    try {
      if (!this.customHostnameService.isConfigured()) {
        await this.useServerHostname(workspaceId, emailingDomainId);

        return;
      }

      const emailingDomain = await this.emailingDomainRepository.findOne(
        workspaceId,
        { where: { id: emailingDomainId } },
      );

      if (!isDefined(emailingDomain)) {
        return;
      }

      const customHostname =
        await this.customHostnameService.findHostnameOrThrow({
          hostname: this.getHostname(emailingDomain),
        });

      const reconciliation = await this.planReconciliation({
        emailingDomain,
        customHostname,
        isUserTriggered: true,
        isDailyRetryHour: false,
      });

      await this.applyReconciliation(reconciliation);
    } catch (error) {
      this.exceptionHandlerService.captureExceptions([error], {
        workspace: { id: workspaceId },
      });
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
}
