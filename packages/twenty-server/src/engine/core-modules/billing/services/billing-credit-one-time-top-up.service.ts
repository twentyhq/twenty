/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';

import {
  CREDIT_ONE_TIME_TOP_UP_CREDIT_AMOUNT_RANGE,
  CREDIT_ONE_TIME_TOP_UP_UNIT_PRICE_CENTS,
  INTERNAL_CREDITS_PER_DISPLAY_CREDIT,
} from 'twenty-shared/constants';
import { isCreditOneTimeTopUpAllowed, isDefined } from 'twenty-shared/utils';

import type Stripe from 'stripe';

import { getCustomerIdFromInvoice } from 'src/engine/core-modules/billing-webhook/utils/get-customer-id-from-invoice.util';
import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { CREDIT_TOP_UP } from 'src/engine/core-modules/billing/constants/credit-top-up.constant';
import { type BillingCreditOneTimeTopUpDTO } from 'src/engine/core-modules/billing/dtos/billing-credit-one-time-top-up.dto';
import { type BillingCreditGrantEntity } from 'src/engine/core-modules/billing/entities/billing-credit-grant.entity';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingCreditGrantType } from 'src/engine/core-modules/billing/enums/billing-credit-grant-type.enum';
import { BillingCreditOneTimeTopUpStatus } from 'src/engine/core-modules/billing/enums/billing-credit-one-time-top-up-status.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { BillingCreditService } from 'src/engine/core-modules/billing/services/billing-credit.service';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { StripeCustomerService } from 'src/engine/core-modules/billing/stripe/services/stripe-customer.service';
import { StripeInvoiceService } from 'src/engine/core-modules/billing/stripe/services/stripe-invoice.service';
import { StripeSubscriptionService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription.service';
import { isSendInvoiceSubscription } from 'src/engine/core-modules/billing/utils/is-send-invoice-subscription.util';
import { parseCreditTopUpInvoiceMetadata } from 'src/engine/core-modules/billing/utils/parse-credit-top-up-invoice-metadata.util';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class BillingCreditOneTimeTopUpService {
  private readonly logger = new Logger(BillingCreditOneTimeTopUpService.name);

  constructor(
    private readonly billingCreditService: BillingCreditService,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly stripeCustomerService: StripeCustomerService,
    private readonly stripeInvoiceService: StripeInvoiceService,
    private readonly stripeSubscriptionService: StripeSubscriptionService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    @InjectWorkspaceScopedRepository(BillingCustomerEntity)
    private readonly billingCustomerRepository: WorkspaceScopedRepository<BillingCustomerEntity>,
  ) {}

  async purchase({
    workspaceId,
    userId,
    creditAmount,
    idempotencyKey,
  }: {
    workspaceId: string;
    userId: string;
    creditAmount: number;
    idempotencyKey: string;
  }): Promise<BillingCreditOneTimeTopUpDTO> {
    const { minimum, maximum } = CREDIT_ONE_TIME_TOP_UP_CREDIT_AMOUNT_RANGE;

    if (creditAmount < minimum || creditAmount > maximum) {
      throw new BillingException(
        `Cannot buy ${creditAmount} credits for workspace ${workspaceId}: not between ${minimum} and ${maximum}`,
        BillingExceptionCode.BILLING_CREDIT_AMOUNT_INVALID,
        {
          userFriendlyMessage: msg`Choose between ${minimum} and ${maximum} credits.`,
        },
      );
    }

    const subscription =
      await this.billingSubscriptionService.getCurrentBillingSubscriptionOrThrow(
        { workspaceId },
      );

    if (
      !isCreditOneTimeTopUpAllowed({
        isActive: subscription.status === SubscriptionStatus.Active,
        isPaidByInvoice: isSendInvoiceSubscription(subscription),
        cancelAt: subscription.cancelAt,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        currency: subscription.currency,
      })
    ) {
      throw new BillingException(
        `Cannot buy credits for workspace ${workspaceId}: subscription ${subscription.id} is ${subscription.status}, canceling, paid by invoice or not in USD`,
        BillingExceptionCode.BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED,
      );
    }

    const { stripeCustomerId, currency } = subscription;
    const stripePaymentMethodId =
      await this.stripeSubscriptionService.getDefaultPaymentMethodId(
        subscription.stripeSubscriptionId,
      );

    if (
      !isDefined(stripePaymentMethodId) &&
      !(await this.stripeCustomerService.ensureDefaultPaymentMethod(
        stripeCustomerId,
      ))
    ) {
      throw new BillingException(
        `Cannot buy credits for workspace ${workspaceId}: customer ${stripeCustomerId} has no payment method`,
        BillingExceptionCode.BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED,
      );
    }

    const creditAmountMicro =
      creditAmount * INTERNAL_CREDITS_PER_DISPLAY_CREDIT;

    const { status, invoice } =
      await this.stripeInvoiceService.chargeOneOffInvoice({
        stripeCustomerId,
        stripePaymentMethodId,
        amountInCents: creditAmount * CREDIT_ONE_TIME_TOP_UP_UNIT_PRICE_CENTS,
        currency,
        description: 'One-time credit purchase',
        lineDescription: `One-time credit purchase (${creditAmount} credits)`,
        metadata: {
          kind: CREDIT_TOP_UP,
          workspaceId,
          userId,
          creditAmountMicro: String(creditAmountMicro),
        },
        isAutomaticTaxEnabled: subscription.automaticTax?.enabled ?? false,
        idempotencyKey: `credit-top-up-${workspaceId}-${idempotencyKey}`,
      });

    if (status === BillingCreditOneTimeTopUpStatus.PAID) {
      try {
        await this.grantPurchasedCredits({
          workspaceId,
          creditAmountMicro,
          stripeInvoiceId: invoice.id,
          stripeInvoiceNumber: invoice.number,
        });
      } catch (error) {
        this.logger.error(
          `Credit top-up invoice ${invoice.id} of workspace ${workspaceId} is paid but not granted yet, the invoice.paid webhook will grant it: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return {
      status,
      hostedInvoiceUrl:
        status === BillingCreditOneTimeTopUpStatus.REQUIRES_ACTION
          ? (invoice.hosted_invoice_url ?? null)
          : null,
    };
  }

  async grantPurchasedCreditsForPaidInvoice(
    invoice: Stripe.Invoice,
  ): Promise<string | null> {
    const stripeCustomerId = getCustomerIdFromInvoice(invoice);
    const { workspaceId, creditAmountMicro } = parseCreditTopUpInvoiceMetadata(
      invoice.metadata,
    );

    if (!isDefined(workspaceId)) {
      return this.reportUngrantedInvoice(
        invoice,
        'its metadata names no workspace',
      );
    }

    if (!isDefined(creditAmountMicro)) {
      return this.reportUngrantedInvoice(
        invoice,
        `its metadata has no positive credit amount (${invoice.metadata?.creditAmountMicro})`,
      );
    }

    if (!isDefined(stripeCustomerId)) {
      return this.reportUngrantedInvoice(invoice, 'it has no customer');
    }

    const billingCustomer = await this.billingCustomerRepository.findOne(
      workspaceId,
      { where: { stripeCustomerId } },
    );

    if (!isDefined(billingCustomer)) {
      return this.reportUngrantedInvoice(
        invoice,
        `customer ${stripeCustomerId} is not the billing customer of workspace ${workspaceId}`,
      );
    }

    await this.grantPurchasedCredits({
      workspaceId,
      creditAmountMicro,
      stripeInvoiceId: invoice.id,
      stripeInvoiceNumber: invoice.number,
    });

    return workspaceId;
  }

  private async grantPurchasedCredits({
    workspaceId,
    creditAmountMicro,
    stripeInvoiceId,
    stripeInvoiceNumber,
  }: {
    workspaceId: string;
    creditAmountMicro: number;
    stripeInvoiceId: string;
    stripeInvoiceNumber: string | null;
  }): Promise<BillingCreditGrantEntity | null> {
    return this.billingCreditService.grantCredits({
      workspaceId,
      amountMicro: creditAmountMicro,
      type: BillingCreditGrantType.PURCHASE,
      reason: `Credit top-up, invoice ${stripeInvoiceNumber ?? stripeInvoiceId}`,
      idempotencyKey: buildCreditTopUpIdempotencyKey(stripeInvoiceId),
    });
  }

  private reportUngrantedInvoice(
    invoice: Stripe.Invoice,
    reason: string,
  ): null {
    const message = `Paid credit top-up invoice ${invoice.id} granted nothing: ${reason}`;

    this.logger.error(message);
    this.exceptionHandlerService.captureExceptions([
      new BillingException(
        message,
        BillingExceptionCode.BILLING_CREDIT_TOP_UP_NOT_GRANTED,
      ),
    ]);

    return null;
  }
}

const buildCreditTopUpIdempotencyKey = (stripeInvoiceId: string): string =>
  `credit-top-up:${stripeInvoiceId}`;
