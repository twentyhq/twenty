/* @license Enterprise */
import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isDefined } from 'twenty-shared/utils';
import { IsNull } from 'typeorm';
import { type QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

import {
  DnsManagerException,
  DnsManagerExceptionCode,
} from 'src/engine/core-modules/dns-manager/exceptions/dns-manager.exception';
import { isCloudflareConflictError } from 'src/engine/core-modules/dns-manager/utils/is-cloudflare-conflict-error.util';
import { isCloudflareNotFoundError } from 'src/engine/core-modules/dns-manager/utils/is-cloudflare-not-found-error.util';
import { isDeletedCustomHostname } from 'src/engine/core-modules/dns-manager/utils/is-deleted-custom-hostname.util';
import { RECIPIENT_LINKS_HOSTNAME_PREFIX } from 'src/engine/core-modules/emailing-domain/constants/recipient-links-hostname-prefix.constant';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type VerificationRecord } from 'src/engine/core-modules/emailing-domain/drivers/types/verifications-record.type';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';
import { type UnsubscribeHostnameRepair } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-repair.type';
import { areCnameRecordsPublished } from 'src/engine/core-modules/emailing-domain/utils/are-cname-records-published.util';
import { computeUnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/utils/compute-unsubscribe-hostname-reconciliation.util';
import { getUnsubscribeHostnameRepairCondition } from 'src/engine/core-modules/emailing-domain/utils/get-unsubscribe-hostname-repair-condition.util';
import { getRegisteredUnsubscribeHostnames } from 'src/engine/core-modules/emailing-domain/utils/get-registered-unsubscribe-hostnames.util';
import { pickUnsubscribeCustomHostname } from 'src/engine/core-modules/emailing-domain/utils/pick-unsubscribe-custom-hostname.util';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { DnsManagerService } from 'src/engine/core-modules/dns-manager/services/dns-manager.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class UnsubscribeHostnameService {
  private readonly logger = new Logger(UnsubscribeHostnameService.name);

  constructor(
    @InjectWorkspaceScopedRepository(EmailingDomainEntity)
    private readonly emailingDomainRepository: WorkspaceScopedRepository<EmailingDomainEntity>,
    private readonly dnsManagerService: DnsManagerService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  getHostname(
    emailingDomain: Pick<
      EmailingDomainEntity,
      'domain' | 'unsubscribeHostname' | 'unsubscribeHostnameId'
    >,
  ): string {
    if (
      isNonEmptyString(emailingDomain.unsubscribeHostnameId) &&
      isNonEmptyString(emailingDomain.unsubscribeHostname)
    ) {
      return emailingDomain.unsubscribeHostname;
    }

    return `${RECIPIENT_LINKS_HOSTNAME_PREFIX}.${emailingDomain.domain}`;
  }

  async planReconciliation({
    emailingDomain,
    customHostname,
    isUserTriggered,
    isDailyRetryHour,
  }: {
    emailingDomain: EmailingDomainEntity;
    customHostname: CustomHostnameListResponse | undefined;
    isUserTriggered: boolean;
    isDailyRetryHour: boolean;
  }): Promise<UnsubscribeHostnameReconciliation> {
    const reconciliation = computeUnsubscribeHostnameReconciliation({
      customHostname,
      previousStatus: emailingDomain.unsubscribeHostnameStatus,
    });

    const repairCondition = getUnsubscribeHostnameRepairCondition({
      reconciliation,
      isRegistered: isNonEmptyString(emailingDomain.unsubscribeHostnameId),
      isUserTriggered,
      isDailyRetryHour,
    });

    switch (repairCondition) {
      case 'REPAIR':
        return reconciliation;
      case 'SKIP':
        return { status: reconciliation.status, repair: 'NONE' };
      case 'REPAIR_IF_DNS_PUBLISHED': {
        const areRecordsPublished = await this.areCnameRecordsPublished(
          this.getHostname(emailingDomain),
          customHostname,
        );

        if (areRecordsPublished) {
          return reconciliation;
        }

        return { status: reconciliation.status, repair: 'NONE' };
      }
    }
  }

  async applyReconciliation({
    emailingDomain,
    customHostname,
    reconciliation,
  }: {
    emailingDomain: EmailingDomainEntity;
    customHostname: CustomHostnameListResponse | undefined;
    reconciliation: UnsubscribeHostnameReconciliation;
  }): Promise<void> {
    const hostname = this.getHostname(emailingDomain);

    await this.saveStatus({
      emailingDomain,
      status: reconciliation.status,
      hostname,
      unsubscribeHostnameId: customHostname?.id,
    });

    if (reconciliation.repair === 'NONE') {
      return;
    }

    const unsubscribeHostnameId = await this.repairHostname({
      hostname,
      customHostnameId:
        customHostname?.id ?? emailingDomain.unsubscribeHostnameId,
      repair: reconciliation.repair,
    });

    await this.emailingDomainRepository.update(
      emailingDomain.workspaceId,
      { id: emailingDomain.id },
      { unsubscribeHostname: hostname, unsubscribeHostnameId },
    );
  }

  private async repairHostname({
    hostname,
    customHostnameId,
    repair,
  }: {
    hostname: string;
    customHostnameId: string | null | undefined;
    repair: UnsubscribeHostnameRepair;
  }): Promise<string> {
    if (!isNonEmptyString(customHostnameId)) {
      return this.registerOrAdoptHostname(hostname);
    }

    if (repair === 'RESTART') {
      try {
        await this.dnsManagerService.restartHostnameValidation(
          customHostnameId,
        );

        return customHostnameId;
      } catch (error) {
        if (
          !isCloudflareNotFoundError(error) &&
          !isCloudflareConflictError(error)
        ) {
          throw error;
        }
      }
    }

    await this.deleteHostnameIfPresent(customHostnameId);

    return this.registerOrAdoptHostname(hostname);
  }

  private async registerOrAdoptHostname(hostname: string): Promise<string> {
    try {
      const createdHostname =
        await this.dnsManagerService.createHostname(hostname);

      return createdHostname.id;
    } catch (error) {
      if (
        !(error instanceof DnsManagerException) ||
        error.code !== DnsManagerExceptionCode.HOSTNAME_ALREADY_REGISTERED
      ) {
        throw error;
      }
    }

    const customHostnames =
      await this.dnsManagerService.findHostnames(hostname);

    const liveCustomHostname = customHostnames.find(
      (customHostname) => !isDeletedCustomHostname(customHostname),
    );

    if (isDefined(liveCustomHostname)) {
      await this.dnsManagerService.restartHostnameValidation(
        liveCustomHostname.id,
      );

      return liveCustomHostname.id;
    }

    for (const customHostname of customHostnames) {
      await this.deleteHostnameIfPresent(customHostname.id);
    }

    const createdHostname =
      await this.dnsManagerService.createHostname(hostname);

    return createdHostname.id;
  }

  private async deleteHostnameIfPresent(
    customHostnameId: string,
  ): Promise<void> {
    await this.dnsManagerService
      .deleteHostname(customHostnameId)
      .catch((error) => {
        if (!isCloudflareNotFoundError(error)) {
          throw error;
        }
      });
  }

  private async areCnameRecordsPublished(
    hostname: string,
    customHostname: CustomHostnameListResponse | undefined,
  ): Promise<boolean> {
    const cnameRecords = this.dnsManagerService.getCnameRecords({
      hostname,
      ssl: customHostname?.ssl,
    });

    return areCnameRecordsPublished([
      { type: 'CNAME', ...cnameRecords.redirection },
      { type: 'CNAME', ...cnameRecords.ssl },
    ]);
  }

  private async saveStatus({
    emailingDomain,
    status,
    hostname,
    unsubscribeHostnameId,
  }: {
    emailingDomain: EmailingDomainEntity;
    status: UnsubscribeHostnameStatus;
    hostname: string;
    unsubscribeHostnameId: string | undefined;
  }): Promise<void> {
    const isIdUnchanged =
      !isDefined(unsubscribeHostnameId) ||
      unsubscribeHostnameId === emailingDomain.unsubscribeHostnameId;

    if (status === emailingDomain.unsubscribeHostnameStatus && isIdUnchanged) {
      return;
    }

    const update: QueryDeepPartialEntity<EmailingDomainEntity> = {
      unsubscribeHostnameStatus: status,
    };

    if (!isIdUnchanged) {
      update.unsubscribeHostname = hostname;
      update.unsubscribeHostnameId = unsubscribeHostnameId;
    }

    // Matching on the status read keeps an hourly sweep from overwriting a fresher click.
    await this.emailingDomainRepository.update(
      emailingDomain.workspaceId,
      {
        id: emailingDomain.id,
        unsubscribeHostnameStatus:
          emailingDomain.unsubscribeHostnameStatus ?? IsNull(),
      },
      update,
    );
  }

  async deprovision(emailingDomain: EmailingDomainEntity): Promise<void> {
    if (!this.dnsManagerService.isConfigured()) {
      return;
    }

    for (const unsubscribeHostname of getRegisteredUnsubscribeHostnames([
      emailingDomain,
    ])) {
      await this.dnsManagerService.deleteHostnameSilently(unsubscribeHostname);
    }
  }

  async deprovisionAllOrThrow(
    emailingDomains: EmailingDomainEntity[],
  ): Promise<void> {
    if (!this.dnsManagerService.isConfigured()) {
      return;
    }

    for (const unsubscribeHostname of getRegisteredUnsubscribeHostnames(
      emailingDomains,
    )) {
      await this.dnsManagerService.deleteHostnameIfExists({
        hostname: unsubscribeHostname,
      });
    }
  }

  async sync(workspaceId: string, emailingDomainId: string): Promise<void> {
    try {
      if (!this.dnsManagerService.isConfigured()) {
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

      const customHostname = pickUnsubscribeCustomHostname(
        await this.dnsManagerService.findHostnames(
          this.getHostname(emailingDomain),
        ),
      );

      const reconciliation = await this.planReconciliation({
        emailingDomain,
        customHostname,
        isUserTriggered: true,
        isDailyRetryHour: false,
      });

      await this.applyReconciliation({
        emailingDomain,
        customHostname,
        reconciliation,
      });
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
      !this.dnsManagerService.isConfigured() ||
      !isNonEmptyString(emailingDomain.unsubscribeHostname)
    ) {
      return [];
    }

    try {
      const hostnameWithRecords =
        await this.dnsManagerService.getHostnameWithRecords(
          emailingDomain.unsubscribeHostname,
        );

      if (!isDefined(hostnameWithRecords)) {
        const cnameRecords = this.dnsManagerService.getCnameRecords({
          hostname: emailingDomain.unsubscribeHostname,
        });

        return [cnameRecords.redirection, cnameRecords.ssl].map((record) => ({
          type: 'CNAME' as const,
          key: record.key,
          value: record.value,
          status: 'pending',
        }));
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
