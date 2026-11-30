import { type WorkspaceActivationSubscription } from 'src/engine/core-modules/billing-webhook/types/workspace-activation-subscription.type';
import { computeWorkspaceActivationAction } from 'src/engine/core-modules/billing-webhook/utils/compute-workspace-activation-action.util';

const NOW_IN_SECONDS = 1_800_000_000;
const ONE_HOUR_IN_SECONDS = 60 * 60;
const TEN_DAYS_IN_SECONDS = 10 * 24 * ONE_HOUR_IN_SECONDS;

const buildSubscription = (
  overrides: Partial<WorkspaceActivationSubscription> = {},
): WorkspaceActivationSubscription => ({
  id: 'sub_1',
  status: 'active',
  trial_end: NOW_IN_SECONDS - TEN_DAYS_IN_SECONDS,
  cancel_at_period_end: false,
  canceled_at: null,
  ...overrides,
});

const NO_EXHAUSTED_INVOICE = new Set<string>();

describe('computeWorkspaceActivationAction', () => {
  it('reactivates an active subscription', () => {
    expect(
      computeWorkspaceActivationAction({
        subscriptions: [buildSubscription()],
        subscriptionIdsWithExhaustedInvoice: NO_EXHAUSTED_INVOICE,
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBe('reactivate');
  });

  it('suspends an active subscription with an invoice out of retries', () => {
    expect(
      computeWorkspaceActivationAction({
        subscriptions: [buildSubscription()],
        subscriptionIdsWithExhaustedInvoice: new Set(['sub_1']),
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBe('suspend');
  });

  it('suspends an unpaid subscription', () => {
    expect(
      computeWorkspaceActivationAction({
        subscriptions: [buildSubscription({ status: 'unpaid' })],
        subscriptionIdsWithExhaustedInvoice: NO_EXHAUSTED_INVOICE,
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBe('suspend');
  });

  it('leaves a past due subscription alone while Stripe retries', () => {
    expect(
      computeWorkspaceActivationAction({
        subscriptions: [buildSubscription({ status: 'past_due' })],
        subscriptionIdsWithExhaustedInvoice: NO_EXHAUSTED_INVOICE,
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBe('none');
  });

  it('suspends a subscription past due within a day of its trial end', () => {
    expect(
      computeWorkspaceActivationAction({
        subscriptions: [
          buildSubscription({
            status: 'past_due',
            trial_end: NOW_IN_SECONDS - ONE_HOUR_IN_SECONDS,
          }),
        ],
        subscriptionIdsWithExhaustedInvoice: NO_EXHAUSTED_INVOICE,
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBe('suspend');
  });

  it('keeps the workspace active while another subscription is active', () => {
    expect(
      computeWorkspaceActivationAction({
        subscriptions: [
          buildSubscription({ id: 'sub_old', status: 'canceled' }),
          buildSubscription({ id: 'sub_new' }),
        ],
        subscriptionIdsWithExhaustedInvoice: NO_EXHAUSTED_INVOICE,
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBe('reactivate');
  });

  it('does nothing without subscriptions', () => {
    expect(
      computeWorkspaceActivationAction({
        subscriptions: [],
        subscriptionIdsWithExhaustedInvoice: NO_EXHAUSTED_INVOICE,
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBe('none');
  });
});
