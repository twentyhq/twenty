import { Injectable } from '@nestjs/common';

import { CAMPAIGN_MAILBOX_SENDS_PER_MINUTE } from 'twenty-shared/constants';

import { SEND_SLOT_RETRY } from 'src/engine/core-modules/emailing-domain/constants/send-slot-retry.constant';
import { type SendSlotRefusal } from 'src/engine/core-modules/emailing-domain/types/send-slot-refusal.type';
import {
  UsageLimitException,
  UsageLimitExceptionCode,
} from 'src/engine/core-modules/usage-limit/exceptions/usage-limit.exception';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { UsageLimitSpeedService } from 'src/engine/core-modules/usage-limit/services/usage-limit-speed.service';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

const MAILBOX_SEND_WINDOW_MS = 60_000;

@Injectable()
export class CampaignSendSlotService {
  constructor(
    private readonly usageLimitSpeedService: UsageLimitSpeedService,
    private readonly throttlerService: ThrottlerService,
  ) {}

  // Queue delays only make sends eligible, so a worker backlog or two campaigns
  // from one inbox could still send together. A burst of one keeps it even.
  async findMailboxSendSlotRefusal({
    connectedAccountId,
    requestedSlotCount = 1,
  }: {
    connectedAccountId: string;
    requestedSlotCount?: number;
  }): Promise<SendSlotRefusal | null> {
    const [admittedCount, , retryAfterMs] =
      await this.throttlerService.tryConsumeTokenBuckets({
        buckets: [
          {
            key: `campaign-mailbox-send:${connectedAccountId}`,
            burst: requestedSlotCount,
            refillPerWindow: CAMPAIGN_MAILBOX_SENDS_PER_MINUTE,
            windowMs: MAILBOX_SEND_WINDOW_MS,
          },
        ],
        tokensToConsume: requestedSlotCount,
        allowPartial: false,
      });

    if (admittedCount === requestedSlotCount) {
      return null;
    }

    return {
      retryDelayMs: Math.max(retryAfterMs, SEND_SLOT_RETRY.minDelayMs),
      windowMs: MAILBOX_SEND_WINDOW_MS,
      limitValue: null,
    };
  }

  // Returns null when the slots were consumed, or how long to wait when the
  // workspace token bucket refused them.
  async findSendSlotRefusal({
    workspaceId,
    requestedSlotCount = 1,
  }: {
    workspaceId: string;
    requestedSlotCount?: number;
  }): Promise<SendSlotRefusal | null> {
    try {
      await this.usageLimitSpeedService.consumeOrThrow({
        resourceType: UsageResourceType.EMAIL,
        operationType: UsageOperationType.MESSAGE_CAMPAIGN_SEND,
        authContext: buildSystemAuthContext(workspaceId),
        cost: requestedSlotCount,
      });

      return null;
    } catch (error) {
      if (
        !(error instanceof UsageLimitException) ||
        error.code !== UsageLimitExceptionCode.RATE_LIMITED
      ) {
        throw error;
      }

      return {
        retryDelayMs: Math.max(
          error.exhaustedScope?.retryAfterMs ?? 0,
          SEND_SLOT_RETRY.minDelayMs,
        ),
        windowMs:
          error.exhaustedScope?.periodUnit === 'second'
            ? (error.exhaustedScope.periodCount ?? 0) * 1000
            : 0,
        limitValue: error.exhaustedScope?.limitValue ?? null,
      };
    }
  }
}
