import { SignInUpTwoFactorAuthenticationProvision } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthenticationProvision';
import { SignInUpTwoFactorAuthenticationRecovery } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthenticationRecovery';
import { SignInUpTOTPVerification } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthenticationVerification';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const SignInUpTwoFactorAuthentication = () => {
  const signInUpStep = useAtomStateValue(signInUpStepState);
  const [provisioningUri, setProvisioningUri] = useState<string | null>(null);

  if (signInUpStep === SignInUpStep.TwoFactorAuthenticationProvision) {
    return (
      <SignInUpTwoFactorAuthenticationProvision
        provisioningUri={provisioningUri}
        onProvisioningUriLoaded={setProvisioningUri}
      />
    );
  }

  if (signInUpStep === SignInUpStep.TwoFactorAuthenticationRecovery) {
    return (
      <SignInUpTwoFactorAuthenticationRecovery
        onProvisioningUriLoaded={setProvisioningUri}
      />
    );
  }

  return (
    <SignInUpTOTPVerification isProvisioning={isDefined(provisioningUri)} />
  );
};
