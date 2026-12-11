import { SignInUpTwoFactorAuthenticationProvision } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthenticationProvision';
import { SignInUpTwoFactorAuthenticationRecovery } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthenticationRecovery';
import { SignInUpTOTPVerification } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthenticationVerification';
import { TwoFactorAuthenticationProvisioningComponentInstanceContext } from '@/auth/states/contexts/TwoFactorAuthenticationProvisioningComponentInstanceContext';
import { loginTokenState } from '@/auth/states/loginTokenState';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const SignInUpTwoFactorAuthentication = () => {
  const signInUpStep = useAtomStateValue(signInUpStepState);
  const loginToken = useAtomStateValue(loginTokenState);

  return (
    <TwoFactorAuthenticationProvisioningComponentInstanceContext.Provider
      value={{ instanceId: loginToken ?? '' }}
    >
      {signInUpStep === SignInUpStep.TwoFactorAuthenticationProvision && (
        <SignInUpTwoFactorAuthenticationProvision />
      )}
      {signInUpStep === SignInUpStep.TwoFactorAuthenticationVerification && (
        <SignInUpTOTPVerification />
      )}
      {signInUpStep === SignInUpStep.TwoFactorAuthenticationRecovery && (
        <SignInUpTwoFactorAuthenticationRecovery />
      )}
    </TwoFactorAuthenticationProvisioningComponentInstanceContext.Provider>
  );
};
