import { useCallback } from 'react';

import { billingCheckoutSessionState } from '@/auth/states/billingCheckoutSessionState';
import { returnToPathState } from '@/auth/states/returnToPathState';
import { serializeNonDefaultBillingCheckoutSession } from '@/auth/utils/serializeNonDefaultBillingCheckoutSession';
import { i18n } from '@lingui/core';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { BILLING_CHECKOUT_SESSION_QUERY_PARAM } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

export const useBuildSearchParamsFromUrlSyncedStates = () => {
  const store = useStore();
  const buildSearchParamsFromUrlSyncedStates = useCallback(async () => {
    const billingCheckoutSession = serializeNonDefaultBillingCheckoutSession(
      store.get(billingCheckoutSessionState.atom),
    );
    const returnToPath = store.get(returnToPathState.atom);

    const output = {
      ...(isDefined(billingCheckoutSession)
        ? { [BILLING_CHECKOUT_SESSION_QUERY_PARAM]: billingCheckoutSession }
        : {}),
      ...(isNonEmptyString(returnToPath) ? { returnToPath } : {}),
      ...(isNonEmptyString(i18n.locale) ? { locale: i18n.locale } : {}),
    };

    return output;
  }, [store]);

  return {
    buildSearchParamsFromUrlSyncedStates,
  };
};
