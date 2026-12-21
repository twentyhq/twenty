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
import { RECIPIENT_LINKS_HOSTNAME_PREFIX } from 'src/engine/core-modules/emailing-domain/constants/recipient-links-hostname-prefix.constant';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type VerificationRecord } from 'src/engine/core-modules/emailing-domain/drivers/types/verifications-record.type';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';
import { areCnameRecordsPublished } from 'src/engine/core-modules/emailing-domain/utils/are-cname-records-published.util';
import { computeUnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/utils/compute-unsubscribe-hostname-reconciliation.util';
import { getRegisteredUnsubscribeHostnames } from 'src/engine/core-modules/emailing-domain/utils/get-registered-unsubscribe-hostnames.util';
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

  private async registerOrAdoptHostname(hostname: string): Promise<string> {
    try {
      const createdHostname =
        await this.dnsManagerService.registerHostname(hostname);

      return createdHostname.id;
    } catch (error) {
      if (
        error instanceof DnsManagerException &&
        error.code === DnsManagerExceptionCode.HOSTNAME_ALREADY_REGISTERED
      ) {
        const existingHostnameId =
          await this.dnsManagerService.getHostnameId(hostname);

        if (isNonEmptyString(existingHostnameId)) {
          return existingHostnameId;
        }
      }

      throw error;
    }
  }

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

  async reconcile({
    emailingDomain,
    customHostname,
    isUserTriggered,
    isRepairAllowed,
  }: {
    emailingDomain: EmailingDomainEntity;
    customHostname: CustomHostnameListResponse | undefined;
    isUserTriggered: boolean;
    isRepairAllowed: boolean;
  }): Promise<UnsubscribeHostnameReconciliation['action']> {
    const hostname = this.getHostname(emailingDomain);

    const { status, action } = computeUnsubscribeHostnameReconciliation({
      customHostname,
      previousStatus: emailingDomain.unsubscribeHostnameStatus,
      isRegistered: isNonEmptyString(emailingDomain.unsubscribeHostnameId),
      canRepair:
        isUserTriggered ||
        (await this.areCnameRecordsPublished(hostname, customHostname)),
    });

    const appliedAction = isRepairAllowed ? action : 'NONE';

    let unsubscribeHostnameId = customHostname?.id;

    if (appliedAction === 'CREATE') {
      unsubscribeHostnameId = await this.registerOrAdoptHostname(hostname);
    }

    await this.saveReconciliation({
      emailingDomain,
      status,
      hostname,
      unsubscribeHostnameId,
    });

    if (appliedAction === 'RESTART' && isDefined(customHostname)) {
      await this.dnsManagerService.restartHostnameValidation(customHostname.id);
    }

    return appliedAction;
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

  private async saveReconciliation({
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
    const update: QueryDeepPartialEntity<EmailingDomainEntity> = {
      unsubscribeHostnameStatus: status,
    };

    if (isDefined(unsubscribeHostnameId)) {
      update.unsubscribeHostname = hostname;
      update.unsubscribeHostnameId = unsubscribeHostnameId;
    }

    const isUnchanged =
      status === emailingDomain.unsubscribeHostnameStatus &&
      (!isDefined(unsubscribeHostnameId) ||
        unsubscribeHostnameId === emailingDomain.unsubscribeHostnameId);

    if (isUnchanged) {
      return;
    }

    // Skips the write when another reconcile changed the row since it was read.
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

      await this.reconcile({
        emailingDomain,
        customHostname: await this.dnsManagerService.findHostname(
          this.getHostname(emailingDomain),
        ),
        isUserTriggered: true,
        isRepairAllowed: true,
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
