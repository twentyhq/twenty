import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { CREDIT_ONE_TIME_TOP_UP_GRANT_POLLING_INTERVAL_MS } from '@/settings/billing/constants/CreditOneTimeTopUpGrantPollingIntervalMs';
import { CREDIT_ONE_TIME_TOP_UP_GRANT_POLLING_MAX_ATTEMPTS } from '@/settings/billing/constants/CreditOneTimeTopUpGrantPollingMaxAttempts';
import { creditOneTimeTopUpIdempotencyKeyState } from '@/settings/billing/states/creditOneTimeTopUpIdempotencyKeyState';
import { type CreditOneTimeTopUpPaymentAction } from '@/settings/billing/types/CreditOneTimeTopUpPaymentAction';
import { isCreditOneTimeTopUpRefusalError } from '@/settings/billing/utils/isCreditOneTimeTopUpRefusalError';
import { waitForCreditOneTimeTopUpGrant } from '@/settings/billing/utils/waitForCreditOneTimeTopUpGrant';
import { NavigationButton } from '@/ui/input/components/NavigationButton';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useLoadCurrentUser } from '@/users/hooks/useLoadCurrentUser';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { v4 } from 'uuid';
import {
  BillingCreditOneTimeTopUpStatus,
  BillingProductKey,
  GetAiChatUsageDocument,
  GetResourceCreditUsageDocument,
  PurchaseCreditOneTimeTopUpDocument,
} from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';
import { openUrlInNewTab } from '~/utils/openUrlInNewTab';
import { sleep } from '~/utils/sleep';

export const usePurchaseCreditOneTimeTopUp = ({
  dialogId,
}: {
  dialogId: string;
}) => {
  const { t } = useLingui();
  const store = useStore();
  const client = useApolloClient();
  const { closeDialog } = useDialog();
  const { enqueueToast } = useToast();
  const { loadCurrentUser } = useLoadCurrentUser();
  const { formatNumber } = useNumberFormat();

  const [purchaseCreditOneTimeTopUpMutation] = useMutation(
    PurchaseCreditOneTimeTopUpDocument,
  );

  const getIdempotencyKey = (creditAmount: number) => {
    const heldIdempotencyKey = store.get(
      creditOneTimeTopUpIdempotencyKeyState.atom,
    );

    if (heldIdempotencyKey?.creditAmount === creditAmount) {
      return heldIdempotencyKey.idempotencyKey;
    }

    const idempotencyKey = v4();

    store.set(creditOneTimeTopUpIdempotencyKeyState.atom, {
      creditAmount,
      idempotencyKey,
    });

    return idempotencyKey;
  };

  const fetchWorkspaceCreditsExtraGranted = async () => {
    const { data } = await client.query({
      query: GetResourceCreditUsageDocument,
      fetchPolicy: 'network-only',
    });

    return data?.getResourceCreditUsage.find(
      ({ productKey }) => productKey === BillingProductKey.RESOURCE_CREDIT,
    )?.workspaceCreditsExtraGranted;
  };

  const refreshWorkspaceCredits = async () => {
    try {
      await loadCurrentUser();
      await client.refetchQueries({
        include: [GetResourceCreditUsageDocument, GetAiChatUsageDocument],
      });
    } catch {
      logError(
        'Credits were added but the workspace credits could not be refreshed',
      );
    }
  };

  const enqueueCreditsAddedToast = (creditAmount: number) => {
    const creditAmountDisplay = formatNumber(creditAmount);

    enqueueToast({
      status: 'success',
      children: plural(creditAmount, {
        one: `${creditAmountDisplay} credit added.`,
        other: `${creditAmountDisplay} credits added.`,
      }),
    });
  };

  const enqueuePaymentNotConfirmedToast = () =>
    enqueueToast({
      status: 'warning',
      children: t`Your payment is not confirmed yet. Credits are added as soon as it goes through.`,
      action: (
        <NavigationButton
          to={getSettingsPath(SettingsPath.Billing)}
          variant="ghost"
          size="sm"
        >
          {t`Go to billing`}
        </NavigationButton>
      ),
    });

  const submitCreditOneTimeTopUpPurchase = async ({
    creditAmount,
    idempotencyKey,
  }: {
    creditAmount: number;
    idempotencyKey: string;
  }) => {
    try {
      const { data } = await purchaseCreditOneTimeTopUpMutation({
        variables: { creditAmount, idempotencyKey },
      });

      if (!isDefined(data?.purchaseCreditOneTimeTopUp)) {
        enqueueToast({ status: 'error', children: t`An error occurred.` });
      }

      return data?.purchaseCreditOneTimeTopUp;
    } catch (error) {
      if (isCreditOneTimeTopUpRefusalError(error)) {
        store.set(creditOneTimeTopUpIdempotencyKeyState.atom, null);
      }

      enqueueToast(getToastOptionsFromError({ error }));

      return undefined;
    }
  };

  const purchaseCreditOneTimeTopUp = async (
    creditAmount: number,
  ): Promise<CreditOneTimeTopUpPaymentAction | undefined> => {
    const creditOneTimeTopUp = await submitCreditOneTimeTopUpPurchase({
      creditAmount,
      idempotencyKey: getIdempotencyKey(creditAmount),
    });

    if (!isDefined(creditOneTimeTopUp)) {
      return undefined;
    }

    store.set(creditOneTimeTopUpIdempotencyKeyState.atom, null);

    switch (creditOneTimeTopUp.status) {
      case BillingCreditOneTimeTopUpStatus.PAID:
        closeDialog(dialogId);
        await refreshWorkspaceCredits();
        enqueueCreditsAddedToast(creditAmount);

        return undefined;
      case BillingCreditOneTimeTopUpStatus.PROCESSING:
        closeDialog(dialogId);
        enqueueToast({
          status: 'info',
          children: t`Your payment is processing. Credits are added as soon as it goes through.`,
        });

        return undefined;
      case BillingCreditOneTimeTopUpStatus.REQUIRES_ACTION: {
        if (!isDefined(creditOneTimeTopUp.hostedInvoiceUrl)) {
          closeDialog(dialogId);
          enqueuePaymentNotConfirmedToast();

          return undefined;
        }

        const initialWorkspaceCreditsExtraGranted =
          await fetchWorkspaceCreditsExtraGranted().catch(() => undefined);

        return {
          creditAmount,
          hostedInvoiceUrl: creditOneTimeTopUp.hostedInvoiceUrl,
          initialWorkspaceCreditsExtraGranted,
        };
      }
    }
  };

  const openCreditOneTimeTopUpPaymentPage = async ({
    creditAmount,
    hostedInvoiceUrl,
    initialWorkspaceCreditsExtraGranted,
  }: CreditOneTimeTopUpPaymentAction) => {
    openUrlInNewTab(hostedInvoiceUrl);
    closeDialog(dialogId);

    if (!isDefined(initialWorkspaceCreditsExtraGranted)) {
      enqueuePaymentNotConfirmedToast();

      return;
    }

    const isGranted = await waitForCreditOneTimeTopUpGrant({
      creditAmount,
      fetchWorkspaceCreditsExtraGranted,
      initialWorkspaceCreditsExtraGranted,
      waitBeforeAttempt: () =>
        sleep(CREDIT_ONE_TIME_TOP_UP_GRANT_POLLING_INTERVAL_MS),
      maxAttempts: CREDIT_ONE_TIME_TOP_UP_GRANT_POLLING_MAX_ATTEMPTS,
    });

    if (!isGranted) {
      enqueuePaymentNotConfirmedToast();

      return;
    }

    await refreshWorkspaceCredits();
    enqueueCreditsAddedToast(creditAmount);
  };

  return {
    purchaseCreditOneTimeTopUp,
    openCreditOneTimeTopUpPaymentPage,
  };
};
