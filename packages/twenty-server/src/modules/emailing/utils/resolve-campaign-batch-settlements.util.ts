import { CAMPAIGN_DELIVERY_STATE } from 'src/engine/core-modules/emailing-domain/constants/campaign-delivery-state.constant';
import { CAMPAIGN_FAILURE_REASON } from 'src/engine/core-modules/emailing-domain/constants/campaign-failure-reason.constant';
import { type EmailingDomainSendEmailBatchResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-result.type';
import { type CampaignDeliverySettlement } from 'src/modules/emailing/types/campaign-delivery-settlement.type';
import { resolveCampaignSendFailure } from 'src/modules/emailing/utils/resolve-campaign-send-failure.util';
import { isDefined } from 'twenty-shared/utils';

export const resolveCampaignBatchSettlements = ({
  claimedRecipients,
  outcome,
}: {
  claimedRecipients: { messageId: string }[];
  outcome: EmailingDomainSendEmailBatchResult;
}): CampaignDeliverySettlement[] => {
  const settlementByDeliveryId = new Map<string, CampaignDeliverySettlement>();

  for (const entry of outcome.entries) {
    const recipient = claimedRecipients[entry.recipientIndex];

    if (!isDefined(recipient)) {
      continue;
    }

    if (!isDefined(entry.messageId)) {
      const { state, skipReason, failureReason } = resolveCampaignSendFailure(
        new Error(entry.errorMessage ?? 'Provider rejected the destination'),
      );

      settlementByDeliveryId.set(recipient.messageId, {
        deliveryId: recipient.messageId,
        state,
        skipReason,
        failureReason,
        providerMessageId: null,
        sentAt: null,
      });

      continue;
    }

    settlementByDeliveryId.set(recipient.messageId, {
      deliveryId: recipient.messageId,
      state: CAMPAIGN_DELIVERY_STATE.SENT,
      skipReason: null,
      failureReason: null,
      providerMessageId: entry.messageId,
      sentAt: new Date(),
    });
  }

  for (const recipient of claimedRecipients) {
    if (settlementByDeliveryId.has(recipient.messageId)) {
      continue;
    }

    settlementByDeliveryId.set(recipient.messageId, {
      deliveryId: recipient.messageId,
      state: CAMPAIGN_DELIVERY_STATE.FAILED,
      skipReason: null,
      failureReason: CAMPAIGN_FAILURE_REASON.UNKNOWN,
      providerMessageId: null,
      sentAt: null,
    });
  }

  return [...settlementByDeliveryId.values()];
};
