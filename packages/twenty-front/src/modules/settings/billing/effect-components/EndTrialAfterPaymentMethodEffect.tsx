import { ASK_AI_THREAD_ID_QUERY_PARAM } from '@/ai-chat/constants/AskAiThreadIdQueryParam';
import { useOpenAskAiThread } from '@/ai-chat/threads/hooks/useOpenAskAiThread';
import { START_SUBSCRIPTION_AFTER_PAYMENT_METHOD_QUERY_PARAM } from '@/settings/billing/constants/StartSubscriptionAfterPaymentMethodQueryParam';
import { useEndSubscriptionTrialPeriod } from '@/settings/billing/hooks/useEndSubscriptionTrialPeriod';
import { isEndingSubscriptionTrialPeriodState } from '@/settings/billing/states/isEndingSubscriptionTrialPeriodState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { useSubscriptionStatus } from '@/workspace/hooks/useSubscriptionStatus';
import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { SubscriptionStatus } from '~/generated-metadata/graphql';

export const EndTrialAfterPaymentMethodEffect = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const subscriptionStatus = useSubscriptionStatus();
  const { endTrialPeriod } = useEndSubscriptionTrialPeriod();
  const { openAskAiThread } = useOpenAskAiThread();
  const { enqueueToast } = useToast();

  const searchParams = new URLSearchParams(location.search);
  const askAiThreadId = searchParams.get(ASK_AI_THREAD_ID_QUERY_PARAM);

  const cleanUpQueryParams = useCallback(() => {
    const searchParams = new URLSearchParams(location.search);

    searchParams.delete(START_SUBSCRIPTION_AFTER_PAYMENT_METHOD_QUERY_PARAM);
    searchParams.delete(ASK_AI_THREAD_ID_QUERY_PARAM);

    const cleanedSearch = searchParams.toString();

    navigate(
      `${location.pathname}${cleanedSearch.length > 0 ? `?${cleanedSearch}` : ''}${location.hash}`,
      { replace: true },
    );
  }, [location.hash, location.pathname, location.search, navigate]);

  const startSubscription = useCallback(async () => {
    if (subscriptionStatus !== SubscriptionStatus.Trialing) {
      cleanUpQueryParams();
      return;
    }

    if (jotaiStore.get(isEndingSubscriptionTrialPeriodState.atom)) {
      return;
    }
    jotaiStore.set(isEndingSubscriptionTrialPeriodState.atom, true);

    try {
      const { success, hasPaymentMethod } = await endTrialPeriod({
        skipPaymentMethodRedirect: true,
      });

      if (success) {
        if (isNonEmptyString(askAiThreadId)) {
          openAskAiThread(askAiThreadId);
        }
      } else if (isDefined(hasPaymentMethod) && !hasPaymentMethod) {
        enqueueToast({
          status: 'error',
          children: t`No payment method found. Please update your billing details.`,
        });
      }
    } finally {
      cleanUpQueryParams();
      jotaiStore.set(isEndingSubscriptionTrialPeriodState.atom, false);
    }
  }, [
    askAiThreadId,
    cleanUpQueryParams,
    endTrialPeriod,
    enqueueToast,
    openAskAiThread,
    subscriptionStatus,
  ]);

  useEffect(() => {
    if (!isDefined(subscriptionStatus)) {
      return;
    }
    void startSubscription();
  }, [startSubscription, subscriptionStatus]);

  return null;
};
