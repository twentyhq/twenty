/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { addDays, subHours } from 'date-fns';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IsNull, LessThanOrEqual, MoreThan, Repository } from 'typeorm';

import { APPLICATION_TRIAL_DECLINED_CHARGE_RETRY_DELAY_HOURS } from 'src/engine/core-modules/billing/application-trials/constants/application-trial-declined-charge-retry-delay-hours.constant';
import { CONVERT_APPLICATION_TRIALS_JOB_NAME } from 'src/engine/core-modules/billing/application-trials/constants/convert-application-trials-job-name.constant';
import { BillingApplicationTrialEntity } from 'src/engine/core-modules/billing/application-trials/entities/billing-application-trial.entity';
import { type ConvertApplicationTrialsJobData } from 'src/engine/core-modules/billing/application-trials/jobs/convert-application-trials.job';
import { omitDeclaredApplicationPricesInTrial } from 'src/engine/core-modules/billing/application-trials/utils/omit-declared-application-prices-in-trial.util';
import { UPDATE_SUBSCRIPTION_QUANTITY_JOB_RETRY_OPTIONS } from 'src/engine/core-modules/billing/constants/update-subscription-quantity-job-retry-options.constant';
import { type DeclaredApplicationPrice } from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';

@Injectable()
export class BillingApplicationTrialService {
  constructor(
    @InjectRepository(BillingApplicationTrialEntity)
    private readonly billingApplicationTrialRepository: Repository<BillingApplicationTrialEntity>,
    @InjectMessageQueue(MessageQueue.billingQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  async startMissingTrials({
    workspaceId,
    declaredPrices,
  }: {
    workspaceId: string;
    declaredPrices: DeclaredApplicationPrice[];
  }): Promise<void> {
    const now = new Date();

    const trials = declaredPrices.flatMap(
      ({ applicationUniversalIdentifier, price }) =>
        isDefined(price.trialPeriodDays)
          ? [
              {
                workspaceId,
                applicationUniversalIdentifier,
                applicationPriceUniversalIdentifier: price.universalIdentifier,
                endsAt: addDays(now, price.trialPeriodDays),
              },
            ]
          : [],
    );

    if (!isNonEmptyArray(trials)) {
      return;
    }

    await this.billingApplicationTrialRepository
      .createQueryBuilder()
      .insert()
      .values(trials)
      .orIgnore()
      .execute();
  }

  async omitPricesInTrial({
    workspaceId,
    declaredPrices,
  }: {
    workspaceId: string;
    declaredPrices: DeclaredApplicationPrice[];
  }): Promise<DeclaredApplicationPrice[]> {
    if (!declaredPrices.some(({ price }) => isDefined(price.trialPeriodDays))) {
      return declaredPrices;
    }

    const runningTrials = await this.billingApplicationTrialRepository.find({
      where: { workspaceId, endsAt: MoreThan(new Date()) },
    });

    return omitDeclaredApplicationPricesInTrial({
      declaredPrices,
      runningTrials,
    });
  }

  async enqueueEndedTrialConversions(): Promise<void> {
    const now = new Date();

    const endedTrials: { workspaceId: string }[] =
      await this.billingApplicationTrialRepository
        .createQueryBuilder('trial')
        .select('DISTINCT trial."workspaceId"', 'workspaceId')
        .where('trial."endsAt" <= :now', { now })
        .andWhere('trial."convertedAt" IS NULL')
        .andWhere(
          '(trial."lastChargeDeclinedAt" IS NULL OR trial."lastChargeDeclinedAt" <= :retryableBefore)',
          {
            retryableBefore: subHours(
              now,
              APPLICATION_TRIAL_DECLINED_CHARGE_RETRY_DELAY_HOURS,
            ),
          },
        )
        .getRawMany();

    for (const { workspaceId } of endedTrials) {
      await this.messageQueueService.add<ConvertApplicationTrialsJobData>(
        CONVERT_APPLICATION_TRIALS_JOB_NAME,
        { workspaceId },
        {
          ...UPDATE_SUBSCRIPTION_QUANTITY_JOB_RETRY_OPTIONS,
          workspaceId,
          isWorkspaceJob: true,
        },
      );
    }
  }

  async recordEndedTrialsCharge({
    workspaceId,
    endedBefore,
    isPaymentDeclined,
  }: {
    workspaceId: string;
    endedBefore: Date;
    isPaymentDeclined: boolean;
  }): Promise<void> {
    const now = new Date();

    await this.billingApplicationTrialRepository.update(
      {
        workspaceId,
        endsAt: LessThanOrEqual(endedBefore),
        convertedAt: IsNull(),
      },
      isPaymentDeclined ? { lastChargeDeclinedAt: now } : { convertedAt: now },
    );
  }
}
