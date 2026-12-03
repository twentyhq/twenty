import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT } from 'twenty-shared/constants';

import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { type CampaignMailboxReservation } from 'src/modules/emailing/types/campaign-mailbox-reservation.type';

const ALLOWANCE_WINDOW_MS = 24 * 60 * 60 * 1000;

type MailboxRecipientRequest = {
  connectedAccountId: string;
  handle: string;
  recipientCount: number;
};

// Counts campaign recipients per inbox over a fixed day, the way the email
// group send limit does. Recipients are reserved for a whole campaign when
// it starts, so a campaign never stops halfway because the inbox ran out.
@Injectable()
export class CampaignMailboxSendAllowanceService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleEmailing)
    private readonly cacheStorage: CacheStorageService,
  ) {}

  async assertCanSendOrThrow({
    connectedAccountId,
    handle,
    recipientCount,
  }: MailboxRecipientRequest): Promise<void> {
    const reservedCount = Number(
      (await this.cacheStorage.get<number>(
        this.buildKey(connectedAccountId),
      )) ?? 0,
    );

    if (
      reservedCount + recipientCount >
      CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT
    ) {
      throw this.buildAllowanceException({
        handle,
        recipientCount,
        reservedCount,
      });
    }
  }

  async reserveOrThrow({
    connectedAccountId,
    handle,
    recipientCount,
  }: MailboxRecipientRequest): Promise<CampaignMailboxReservation> {
    const key = this.buildKey(connectedAccountId);
    const reservedCount = await this.cacheStorage.incrBy(key, recipientCount);

    await this.cacheStorage.expire(key, ALLOWANCE_WINDOW_MS);

    if (reservedCount <= CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT) {
      return { allowanceKey: key, recipientCount };
    }

    await this.cacheStorage.incrBy(key, -recipientCount);

    throw this.buildAllowanceException({
      handle,
      recipientCount,
      reservedCount: reservedCount - recipientCount,
    });
  }

  // Released from the window it was taken from, even once the next one began.
  async release({
    allowanceKey,
    recipientCount,
  }: CampaignMailboxReservation): Promise<void> {
    await this.cacheStorage.incrBy(allowanceKey, -recipientCount);
  }

  private buildKey(connectedAccountId: string): string {
    const windowIndex = Math.floor(Date.now() / ALLOWANCE_WINDOW_MS);

    return `campaign-mailbox-send:recipients:${connectedAccountId}:${windowIndex}`;
  }

  private buildAllowanceException({
    handle,
    recipientCount,
    reservedCount,
  }: {
    handle: string;
    recipientCount: number;
    reservedCount: number;
  }): EmailingDomainException {
    const limit = CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT;
    const remainingCount = Math.max(limit - reservedCount, 0);

    return new EmailingDomainException(
      `Inbox ${handle} has ${remainingCount} of its ${limit} daily campaign recipients left, and the campaign has ${recipientCount}`,
      EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      {
        userFriendlyMessage: msg`A personal inbox sends to up to ${limit} recipients a day. ${handle} has ${remainingCount} left today and this campaign has ${recipientCount}. Send it from a shared inbox instead.`,
      },
    );
  }
}
