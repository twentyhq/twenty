import { CHECK_EMAILING_DOMAIN_VERIFICATION_CRON_PATTERN } from 'src/engine/core-modules/emailing-domain/constants/check-emailing-domain-verification-cron-pattern.constant';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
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
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';
import { pickUnsubscribeCustomHostname } from 'src/engine/core-modules/emailing-domain/utils/pick-unsubscribe-custom-hostname.util';
import { selectUnsubscribeHostnamesToRepair } from 'src/engine/core-modules/emailing-domain/utils/select-unsubscribe-hostnames-to-repair.util';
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
    await this.refreshUnverifiedDomains().catch(this.captureException);
    await this.reconcileUnsubscribeHostnames().catch(this.captureException);
    await this.reprovisionVerifiedWorkspaces().catch(this.captureException);
  }

  private captureException = (error: unknown) => {
    this.exceptionHandlerService.captureExceptions([error]);
  };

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

    const customHostnamesByHostname = new Map<
      string,
      CustomHostnameListResponse[]
    >();

    for (const customHostname of await this.dnsManagerService.listHostnames()) {
      customHostnamesByHostname.set(customHostname.hostname, [
        ...(customHostnamesByHostname.get(customHostname.hostname) ?? []),
        customHostname,
      ]);
    }

    const sweepHour = Math.floor(Date.now() / (60 * 60 * 1000));

    const emailingDomains = await this.emailingDomainRepository.find();

    const reconciliations: UnsubscribeHostnameReconciliation[] = [];

    for (const emailingDomain of emailingDomains) {
      // A hostname without a Cloudflare id is the server's own host.
      if (
        isNonEmptyString(emailingDomain.unsubscribeHostname) &&
        !isNonEmptyString(emailingDomain.unsubscribeHostnameId)
      ) {
        continue;
      }

      const customHostname = pickUnsubscribeCustomHostname(
        customHostnamesByHostname.get(
          this.unsubscribeHostnameService.getHostname(emailingDomain),
        ) ?? [],
      );

      await this.unsubscribeHostnameService
        .planReconciliation({
          emailingDomain,
          customHostname,
          isUserTriggered: false,
          isDailyRetryHour: this.isDailyRetryHour({
            emailingDomainId: emailingDomain.id,
            sweepHour,
          }),
        })
        .then((reconciliation) => reconciliations.push(reconciliation))
        .catch((error) =>
          this.captureWorkspaceException({ error, emailingDomain }),
        );
    }

    const repairedIds = new Set(
      selectUnsubscribeHostnamesToRepair({
        items: reconciliations
          .filter((reconciliation) => reconciliation.shouldRepair)
          .map((reconciliation) => reconciliation.emailingDomain),
        sweepHour,
        maxRepairs: UNSUBSCRIBE_HOSTNAME_MAX_REPAIRS_PER_SWEEP,
      }).map((emailingDomain) => emailingDomain.id),
    );

    let isRateLimited = false;

    for (const reconciliation of reconciliations) {
      const { emailingDomain } = reconciliation;

      try {
        await this.unsubscribeHostnameService.applyReconciliation({
          ...reconciliation,
          shouldRepair: repairedIds.has(emailingDomain.id) && !isRateLimited,
        });
      } catch (error) {
        isRateLimited = isRateLimited || isCloudflareRateLimitError(error);

        this.captureWorkspaceException({ error, emailingDomain });
      }
    }
  }

  private isDailyRetryHour({
    emailingDomainId,
    sweepHour,
  }: {
    emailingDomainId: string;
    sweepHour: number;
  }) {
    return parseInt(emailingDomainId.slice(0, 8), 16) % 24 === sweepHour % 24;
  }

  private captureWorkspaceException({
    error,
    emailingDomain,
  }: {
    error: unknown;
    emailingDomain: Pick<EmailingDomainEntity, 'workspaceId'>;
  }) {
    this.exceptionHandlerService.captureExceptions([error], {
      workspace: { id: emailingDomain.workspaceId },
    });
  }
}
