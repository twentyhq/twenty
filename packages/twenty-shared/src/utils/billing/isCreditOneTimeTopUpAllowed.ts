import { CurrencyCode } from '@/constants/CurrencyCode';
import { isDefined } from '@/utils/validation/isDefined';

export type CreditOneTimeTopUpSubscription = {
  isActive: boolean;
  isPaidByInvoice: boolean;
  cancelAt: Date | string | null | undefined;
  cancelAtPeriodEnd: boolean | null | undefined;
  currency: string | null | undefined;
};

export const isCreditOneTimeTopUpAllowed = ({
  isActive,
  isPaidByInvoice,
  cancelAt,
  cancelAtPeriodEnd,
  currency,
}: CreditOneTimeTopUpSubscription): boolean =>
  isActive &&
  !isPaidByInvoice &&
  !isDefined(cancelAt) &&
  cancelAtPeriodEnd !== true &&
  currency === CurrencyCode.USD;
