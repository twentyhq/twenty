import { CHECK_EMAILING_DOMAIN_VERIFICATION_CRON_PATTERN } from 'src/engine/core-modules/emailing-domain/constants/check-emailing-domain-verification-cron-pattern.constant';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { Not, Repository } from 'typeorm';

import { DnsManagerService } from 'src/engine/core-modules/dns-manager/services/dns-manager.service';
import { isCloudflareRateLimitError } from 'src/engine/core-modules/dns-manager/utils/is-cloudflare-rate-limit-error.util';
import { UNSUBSCRIBE_HOSTNAME_MAX_REPAIRS_PER_SWEEP } from 'src/engine/core-modules/emailing-domain/constants/unsubscribe-hostname-max-repairs-per-sweep.constant';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { EmailingDomainDriverFactory } from 'src/engine/core-modules/emailing-domain/drivers/emailing-domain-driver.factory';
import { EmailingDomainStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-status.type';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { EmailingDomainService } from 'src/engine/core-modules/emailing-domain/services/emailing-domain.service';
import { UnsubscribeHostnameService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-hostname.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

@Processor(MessageQueue.cronQueue)
export class CheckEmailingDomainVerificationCronJob {
  private readonly logger = new Logger(
    CheckEmailingDomainVerificationCronJob.name,
  );

  constructor(
    // Instance-wide sweep: it enumerates domains across all workspaces and
    // dispatches per-workspace work from what it finds.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(EmailingDomainEntity)
    private readonly emailingDomainRepository: Repository<EmailingDomainEntity>,
    private readonly emailingDomainService: EmailingDomainService,
    private readonly unsubscribeHostnameService: UnsubscribeHostnameService,
    private readonly emailingDomainDriverFactory: EmailingDomainDriverFactory,
    private readonly dnsManagerService: DnsManagerService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  @Process(CheckEmailingDomainVerificationCronJob.name)
  @SentryCronMonitor(
    CheckEmailingDomainVerificationCronJob.name,
    CHECK_EMAILING_DOMAIN_VERIFICATION_CRON_PATTERN,
  )
  async handle(): Promise<void> {
    await this.refreshUnverifiedDomains();
    await this.reconcileUnsubscribeHostnames().catch((error) => {
      this.exceptionHandlerService.captureExceptions([error]);
    });
    await this.reprovisionVerifiedWorkspaces();
  }

  private async reprovisionVerifiedWorkspaces(): Promise<void> {
    const verifiedDomains = await this.emailingDomainRepository.find({
      where: { status: EmailingDomainStatus.VERIFIED },
      select: ['workspaceId'],
    });

    const workspaceIds = new Set(
      verifiedDomains.map((emailingDomain) => emailingDomain.workspaceId),
    );

    for (const workspaceId of workspaceIds) {
      await this.emailingDomainDriverFactory
        .getCurrentDriver()
        .provisionWorkspace(workspaceId)
        .catch((error) => {
          this.logger.error(
            `[${CheckEmailingDomainVerificationCronJob.name}] Cannot reprovision emailing resources for workspace ${workspaceId}: ${error}`,
          );
        });
    }
  }

  private async refreshUnverifiedDomains(): Promise<void> {
    const unverifiedDomains = await this.emailingDomainRepository.find({
      where: { status: Not(EmailingDomainStatus.VERIFIED) },
      select: ['id', 'workspaceId', 'domain'],
    });

    for (const emailingDomain of unverifiedDomains) {
      await this.emailingDomainService
        .verifyEmailingDomain({
          workspaceId: emailingDomain.workspaceId,
          emailingDomainId: emailingDomain.id,
        })
        .catch((error) => {
          this.logger.error(
            `[${CheckEmailingDomainVerificationCronJob.name}] Cannot verify emailing domain ${emailingDomain.domain} of workspace ${emailingDomain.workspaceId}: ${error}`,
          );
        });
    }
  }

  private async reconcileUnsubscribeHostnames(): Promise<void> {
    if (!this.dnsManagerService.isConfigured()) {
      return;
    }

    const customHostnames = await this.dnsManagerService.listHostnames();

    const customHostnameByHostname = new Map(
      customHostnames.map((customHostname) => [
        customHostname.hostname,
        customHostname,
      ]),
    );

    const emailingDomains = await this.emailingDomainRepository.find();

    let remainingRepairCount = UNSUBSCRIBE_HOSTNAME_MAX_REPAIRS_PER_SWEEP;

    for (const emailingDomain of emailingDomains) {
      // A hostname without an id is the server's own, not a Cloudflare one.
      if (
        isNonEmptyString(emailingDomain.unsubscribeHostname) &&
        !isNonEmptyString(emailingDomain.unsubscribeHostnameId)
      ) {
        continue;
      }

      try {
        const hostname =
          this.unsubscribeHostnameService.getHostname(emailingDomain);

        const action = await this.unsubscribeHostnameService.reconcile({
          emailingDomain,
          customHostname:
            customHostnameByHostname.get(hostname) ??
            (await this.dnsManagerService.findHostname(hostname)),
          isUserTriggered: false,
          isRepairAllowed: remainingRepairCount > 0,
        });

        if (action !== 'NONE') {
          remainingRepairCount -= 1;
        }
      } catch (error) {
        if (isCloudflareRateLimitError(error)) {
          remainingRepairCount = 0;
        }

        this.exceptionHandlerService.captureExceptions([error], {
          workspace: { id: emailingDomain.workspaceId },
        });
      }
    }
  }
}
