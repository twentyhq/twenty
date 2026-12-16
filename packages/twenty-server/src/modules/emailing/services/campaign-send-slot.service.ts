import { Injectable } from '@nestjs/common';

import { CAMPAIGN_INBOX_SEND_LIMITS } from 'twenty-shared/constants';

import { SEND_SLOT_RETRY } from 'src/engine/core-modules/emailing-domain/constants/send-slot-retry.constant';
import { type SendSlotRefusal } from 'src/engine/core-modules/emailing-domain/types/send-slot-refusal.type';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import {
  UsageLimitException,
  UsageLimitExceptionCode,
} from 'src/engine/core-modules/usage-limit/exceptions/usage-limit.exception';
import { UsageLimitSpeedService } from 'src/engine/core-modules/usage-limit/services/usage-limit-speed.service';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

const INBOX_SEND_WINDOW_MS = 60_000;

@Injectable()
export class CampaignSendSlotService {
  constructor(
    private readonly usageLimitSpeedService: UsageLimitSpeedService,
    private readonly throttlerService: ThrottlerService,
  ) {}

  async findInboxSendSlotRefusal(
    messageChannelId: string,
  ): Promise<SendSlotRefusal | null> {
    const [admittedCount, , retryAfterMs] =
      await this.throttlerService.tryConsumeTokenBuckets({
        buckets: [
          {
            key: `campaign-inbox-send:${messageChannelId}`,
            burst: 1,
            refillPerWindow: CAMPAIGN_INBOX_SEND_LIMITS.emailsPerMinute,
            windowMs: INBOX_SEND_WINDOW_MS,
          },
        ],
        tokensToConsume: 1,
        allowPartial: false,
      });

    if (admittedCount === 1) {
      return null;
    }

    return {
      retryDelayMs: Math.max(retryAfterMs, SEND_SLOT_RETRY.minDelayMs),
      windowMs: INBOX_SEND_WINDOW_MS,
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
