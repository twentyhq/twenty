import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { CAMPAIGN_INBOX_SEND_LIMITS } from 'twenty-shared/constants';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { type CampaignInboxAllowanceRequest } from 'src/modules/emailing/types/campaign-inbox-allowance-request.type';

const ALLOWANCE_WINDOW_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class CampaignInboxSendAllowanceService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleEmailing)
    private readonly cacheStorage: CacheStorageService,
  ) {}

  async validateAllowanceOrThrow(
    request: CampaignInboxAllowanceRequest,
  ): Promise<void> {
    const reservedCount =
      (await this.cacheStorage.get<number>(this.buildKey(request))) ?? 0;

    this.assertWithinLimitOrThrow({ request, reservedCount });
  }

  async reserveOrThrow(request: CampaignInboxAllowanceRequest): Promise<void> {
    const key = this.buildKey(request);
    const reservedCountWithRequest = await this.cacheStorage.incrBy(
      key,
      request.recipientCount,
    );

    await this.cacheStorage.expire(key, ALLOWANCE_WINDOW_MS);

    try {
      this.assertWithinLimitOrThrow({
        request,
        reservedCount: reservedCountWithRequest - request.recipientCount,
      });
    } catch (error) {
      await this.release(request);

      throw error;
    }
  }

  async release(request: CampaignInboxAllowanceRequest): Promise<void> {
    await this.cacheStorage.incrBy(
      this.buildKey(request),
      -request.recipientCount,
    );
  }

  private assertWithinLimitOrThrow({
    request: { messageChannelId, handle, recipientCount },
    reservedCount,
  }: {
    request: CampaignInboxAllowanceRequest;
    reservedCount: number;
  }): void {
    const { emailsPerDay } = CAMPAIGN_INBOX_SEND_LIMITS;
    const remainingEmailCount = Math.max(emailsPerDay - reservedCount, 0);

    if (recipientCount <= remainingEmailCount) {
      return;
    }

    throw new EmailingDomainException(
      `Message channel ${messageChannelId} has ${remainingEmailCount} of its ${emailsPerDay} daily campaign emails left and cannot send ${recipientCount}`,
      EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_USAGE_LIMIT_REACHED,
      {
        userFriendlyMessage: msg`A personal inbox can send ${emailsPerDay} campaign emails a day. ${handle} has ${remainingEmailCount} left and this campaign has ${recipientCount}. Use a shared inbox instead.`,
      },
    );
  }

  private buildKey({
    messageChannelId,
    sendAt,
  }: CampaignInboxAllowanceRequest): string {
    const windowIndex = Math.floor(sendAt.getTime() / ALLOWANCE_WINDOW_MS);

    return `campaign-inbox-send:recipients:${messageChannelId}:${windowIndex}`;
  }
}
