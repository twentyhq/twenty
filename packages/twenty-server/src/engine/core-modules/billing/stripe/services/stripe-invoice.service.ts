/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import type Stripe from 'stripe';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { isInvoiceRetriesExhausted } from 'src/engine/core-modules/billing/utils/is-invoice-retries-exhausted.util';
import { StripeSDKService } from 'src/engine/core-modules/billing/stripe/stripe-sdk/services/stripe-sdk.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class StripeInvoiceService {
  protected readonly logger = new Logger(StripeInvoiceService.name);
  private readonly stripe: Stripe;

  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly stripeSDKService: StripeSDKService,
  ) {
    if (!this.twentyConfigService.get('IS_BILLING_ENABLED')) {
      return;
    }
    this.stripe = this.stripeSDKService.getStripe(
      this.twentyConfigService.get('BILLING_STRIPE_API_KEY'),
    );
  }

  async listDraftInvoices(
    stripeSubscriptionId: string,
  ): Promise<Stripe.Invoice[]> {
    const invoices = await this.stripe.invoices.list({
      subscription: stripeSubscriptionId,
      status: 'draft',
    });

    return invoices.data;
  }

  async hasExhaustedInvoice(stripeSubscriptionId: string): Promise<boolean> {
    const openInvoices = await this.stripe.invoices
      .list({
        subscription: stripeSubscriptionId,
        status: 'open',
        collection_method: 'charge_automatically',
        limit: 100,
      })
      .autoPagingToArray({ limit: 1000 });

    return openInvoices.some(isInvoiceRetriesExhausted);
  }

  async finalizeInvoice(invoiceId: string): Promise<Stripe.Invoice> {
    return this.stripe.invoices.finalizeInvoice(invoiceId, {
      auto_advance: true,
    });
  }

  async createPendingUpgradeInvoiceItem({
    stripeCustomerId,
    stripeSubscriptionId,
    diffAmountInCents,
    currency,
    description,
  }: {
    stripeCustomerId: string;
    stripeSubscriptionId: string;
    diffAmountInCents: number;
    currency: string;
    description: string;
  }): Promise<void> {
    await this.stripe.invoiceItems.create({
      customer: stripeCustomerId,
      subscription: stripeSubscriptionId,
      amount: diffAmountInCents,
      currency,
      description,
    });
  }

  async createImmediateUpgradeInvoice({
    stripeCustomerId,
    stripeSubscriptionId,
    diffAmountInCents,
    currency,
    description,
  }: {
    stripeCustomerId: string;
    stripeSubscriptionId: string;
    diffAmountInCents: number;
    currency: string;
    description: string;
  }): Promise<void> {
    const invoice = await this.stripe.invoices.create({
      customer: stripeCustomerId,
      subscription: stripeSubscriptionId,
    });

    let finalizedInvoice: Stripe.Invoice;
    let invoiceItemId: string | undefined;

    try {
      const invoiceItem = await this.stripe.invoiceItems.create({
        customer: stripeCustomerId,
        subscription: stripeSubscriptionId,
        invoice: invoice.id,
        amount: diffAmountInCents,
        currency,
        description,
      });

      invoiceItemId = invoiceItem.id;

      finalizedInvoice = await this.stripe.invoices.finalizeInvoice(
        invoice.id,
        {
          auto_advance: false,
        },
      );
    } catch (error) {
      await this.deleteDraftUpgradeInvoice({
        invoiceId: invoice.id,
        invoiceItemId,
      });

      throw error;
    }

    if (finalizedInvoice.status === 'paid') {
      return;
    }

    try {
      await this.stripe.invoices.pay(invoice.id);
    } catch (payError) {
      await this.settleFailedUpgradeInvoiceOrThrow({
        invoiceId: invoice.id,
        payError,
      });
    }
  }

  private async settleFailedUpgradeInvoiceOrThrow({
    invoiceId,
    payError,
  }: {
    invoiceId: string;
    payError: unknown;
  }): Promise<void> {
    const invoice = await this.stripe.invoices.retrieve(invoiceId);

    if (invoice.status === 'paid') {
      return;
    }

    const payErrorMessage = this.getErrorMessage(payError);

    try {
      await this.stripe.invoices.voidInvoice(invoiceId);
    } catch (voidError) {
      const refreshedInvoice = await this.stripe.invoices.retrieve(invoiceId);

      if (refreshedInvoice.status === 'paid') {
        return;
      }

      if (refreshedInvoice.status !== 'void') {
        throw new BillingException(
          `Failed to void upgrade invoice ${invoiceId} after payment failure (${payErrorMessage}): ${this.getErrorMessage(voidError)}`,
          BillingExceptionCode.BILLING_UPGRADE_INVOICE_VOID_FAILED,
        );
      }
    }

    const isCardDecline =
      payError instanceof this.stripe.errors.StripeCardError;

    throw new BillingException(
      `Failed to pay upgrade invoice ${invoiceId}: ${payErrorMessage}`,
      isCardDecline
        ? BillingExceptionCode.BILLING_UPGRADE_INVOICE_PAYMENT_FAILED
        : BillingExceptionCode.BILLING_STRIPE_ERROR,
    );
  }

  private async deleteDraftUpgradeInvoice({
    invoiceId,
    invoiceItemId,
  }: {
    invoiceId: string;
    invoiceItemId?: string;
  }): Promise<void> {
    try {
      await this.stripe.invoices.del(invoiceId);
    } catch (deleteError) {
      this.logger.error(
        `Failed to delete draft upgrade invoice ${invoiceId}: ${this.getErrorMessage(deleteError)}`,
      );
    }

    if (!isDefined(invoiceItemId)) {
      return;
    }

    try {
      await this.stripe.invoiceItems.del(invoiceItemId);
    } catch (deleteError) {
      this.logger.error(
        `Failed to delete upgrade invoice item ${invoiceItemId}: ${this.getErrorMessage(deleteError)}`,
      );
    }
  }

  private getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'unknown error';
  }
}
