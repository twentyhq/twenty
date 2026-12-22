import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

import { billingCheckoutSessionState } from '@/auth/states/billingCheckoutSessionState';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { clientConfigApiStatusState } from '@/client-config/states/clientConfigApiStatusState';
import { isGoogleMessagingEnabledState } from '@/client-config/states/isGoogleMessagingEnabledState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import {
  BillingPlanKey,
  PermissionFlagType,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';
import { SyncEmails } from '~/pages/onboarding/SyncEmails';
import { mockedUserData } from '~/testing/mock-data/users';

const mockTriggerApisOAuth = jest.fn();

jest.mock('@/settings/accounts/hooks/useTriggerApiOAuth', () => ({
  useTriggerApisOAuth: () => ({ triggerApisOAuth: mockTriggerApisOAuth }),
}));

dynamicActivate(SOURCE_LOCALE);

const BILLING_CHECKOUT_SESSION = {
  plan: BillingPlanKey.ORGANIZATION_V2,
  interval: SubscriptionInterval.Month,
  requirePaymentMethod: true,
};

describe('SyncEmails', () => {
  beforeEach(() => {
    resetJotaiStore();
    jest.clearAllMocks();
  });

  it('should keep the plan picked before signing up when connecting a mailbox', async () => {
    jotaiStore.set(isCurrentUserLoadedState.atom, true);
    jotaiStore.set(clientConfigApiStatusState.atom, {
      isLoadedOnce: true,
      isLoading: false,
      isErrored: false,
      isSaved: false,
    });
    jotaiStore.set(isGoogleMessagingEnabledState.atom, true);
    jotaiStore.set(currentUserWorkspaceState.atom, {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [PermissionFlagType.CONNECTED_ACCOUNTS],
    });
    jotaiStore.set(billingCheckoutSessionState.atom, BILLING_CHECKOUT_SESSION);

    render(
      <MemoryRouter>
        <MockedProvider>
          <JotaiProvider store={jotaiStore}>
            <I18nProvider i18n={i18n}>
              <SyncEmails />
            </I18nProvider>
          </JotaiProvider>
        </MockedProvider>
      </MemoryRouter>,
    );

    await userEvent.click(
      screen.getByRole('button', { name: /Continue with Google/ }),
    );

    expect(mockTriggerApisOAuth).toHaveBeenCalledWith(
      ConnectedAccountProvider.GOOGLE,
      expect.objectContaining({
        redirectLocation: expect.stringContaining(
          `billingCheckoutSession=${encodeURIComponent(JSON.stringify(BILLING_CHECKOUT_SESSION))}`,
        ),
      }),
    );
  });
});
