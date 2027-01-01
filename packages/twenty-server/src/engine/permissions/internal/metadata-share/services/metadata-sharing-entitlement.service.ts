/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';

@Injectable()
export class MetadataSharingEntitlementService {
  constructor(
    private readonly billingSubscriptionService: BillingSubscriptionService,
  ) {}

  async assertCanShareMetadataOrThrow(workspaceId: string): Promise<void> {
    const isEntitled =
      await this.billingSubscriptionService.getWorkspaceEntitlementValue(
        workspaceId,
        BillingEntitlementKey.RECORD_SHARING,
      );

    if (!isEntitled) {
      throw new RecordShareException(
        'Sharing is not included in the workspace plan',
        RecordShareExceptionCode.SHARING_NOT_ENTITLED,
        { userFriendlyMessage: msg`Sharing requires the Organization plan.` },
      );
    }
  }
}
