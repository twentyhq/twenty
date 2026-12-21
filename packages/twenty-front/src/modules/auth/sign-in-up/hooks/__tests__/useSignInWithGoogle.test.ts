import { useAuth } from '@/auth/hooks/useAuth';
import { useSignInWithGoogle } from '@/auth/sign-in-up/hooks/useSignInWithGoogle';
import { billingCheckoutSessionState } from '@/auth/states/billingCheckoutSessionState';
import { BILLING_CHECKOUT_SESSION_DEFAULT_VALUE } from '@/settings/billing/constants/BillingCheckoutSessionDefaultValue';
import { renderHook } from '@testing-library/react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  BillingPlanKey,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

jest.mock('react-router-dom', () => ({
  useParams: jest.fn(),
  useSearchParams: jest.fn(),
  Link: jest.fn(),
}));

jest.mock('@/auth/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

describe('useSignInWithGoogle', () => {
  const Wrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
  });

  it('should call signInWithGoogle with correct params', () => {
    const signInWithGoogleMock = jest.fn();
    const mockUseParams = { workspaceInviteHash: 'testHash' };

    const mockSearchParams = new URLSearchParams(
      'inviteToken=testToken&billingCheckoutSessionState={"plan":"Pro","interval":"Month","requirePaymentMethod":true}',
    );

    (useParams as jest.Mock).mockReturnValue(mockUseParams);
    (useSearchParams as jest.Mock).mockReturnValue([mockSearchParams]);
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: signInWithGoogleMock,
    });

    const { result } = renderHook(() => useSignInWithGoogle(), {
      wrapper: Wrapper,
    });
    result.current.signInWithGoogle({
      action: 'join-workspace',
    });

    expect(signInWithGoogleMock).toHaveBeenCalledWith({
      action: 'join-workspace',
      workspaceInviteHash: 'testHash',
      workspacePersonalInviteToken: 'testToken',
      billingCheckoutSession: BILLING_CHECKOUT_SESSION_DEFAULT_VALUE,
    });
  });

  it('should call signInWithGoogle with undefined invite token if not present', () => {
    const signInWithGoogleMock = jest.fn();
    const mockUseParams = { workspaceInviteHash: 'testHash' };
    const mockSearchParams = new URLSearchParams();

    (useParams as jest.Mock).mockReturnValue(mockUseParams);
    (useSearchParams as jest.Mock).mockReturnValue([mockSearchParams]);
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: signInWithGoogleMock,
    });

    const { result } = renderHook(() => useSignInWithGoogle(), {
      wrapper: Wrapper,
    });
    result.current.signInWithGoogle({
      action: 'join-workspace',
    });

    expect(signInWithGoogleMock).toHaveBeenCalledWith({
      action: 'join-workspace',
      workspaceInviteHash: 'testHash',
      workspacePersonalInviteToken: undefined,
      billingCheckoutSession: BILLING_CHECKOUT_SESSION_DEFAULT_VALUE,
    });
  });

  it('should forward the plan chosen before signing in', () => {
    const signInWithGoogleMock = jest.fn();
    const billingCheckoutSession = {
      plan: BillingPlanKey.ORGANIZATION_V2,
      interval: SubscriptionInterval.Year,
      requirePaymentMethod: true,
    };

    (useParams as jest.Mock).mockReturnValue({});
    (useSearchParams as jest.Mock).mockReturnValue([new URLSearchParams()]);
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: signInWithGoogleMock,
    });

    const { result } = renderHook(() => useSignInWithGoogle(), {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks: [],
        onInitializeJotaiStore: (store) =>
          store.set(billingCheckoutSessionState.atom, billingCheckoutSession),
      }),
    });
    result.current.signInWithGoogle({
      action: 'create-new-workspace',
    });

    expect(signInWithGoogleMock).toHaveBeenCalledWith({
      action: 'create-new-workspace',
      workspaceInviteHash: undefined,
      workspacePersonalInviteToken: undefined,
      billingCheckoutSession,
    });
  });
});
