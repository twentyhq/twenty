import { useAuth } from '@/auth/hooks/useAuth';
import { StyledTwoFactorInstructions } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthenticationStyles';
import { loginTokenState } from '@/auth/states/loginTokenState';
import { twoFactorAuthenticationProvisioningUriComponentState } from '@/auth/states/twoFactorAuthenticationProvisioningUriComponentState';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { getTwoFactorAuthenticationErrorToastOptions } from '@/auth/utils/getTwoFactorAuthenticationErrorToastOptions';
import { useGetCaptchaToken } from '@/captcha/hooks/useGetCaptchaToken';
import { ONBOARDING_CONTENT_BLOCK_WIDTH } from '@/onboarding/constants/OnboardingContentBlockWidth';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { styled } from '@linaria/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type FormEvent, useState } from 'react';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { MainButton } from 'twenty-ui/components/input';
import { useToast } from 'twenty-ui/components/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useNavigateApp } from '~/hooks/useNavigateApp';

const StyledForm = styled.form`
  align-items: center;
  display: flex;
  flex-direction: column;
  max-width: 100%;
  width: ${ONBOARDING_CONTENT_BLOCK_WIDTH}px;
`;

const StyledInputContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
  width: 100%;
`;

const StyledActionBackLinkContainer = styled.div`
  margin: ${themeCssVariables.spacing[3]} 0 0;
`;

export const SignInUpTwoFactorAuthenticationRecovery = () => {
  const [recoveryCode, setRecoveryCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { getAuthTokensFromTwoFactorAuthenticationRecoveryCode } = useAuth();
  const { enqueueToast } = useToast();
  const navigate = useNavigateApp();
  const { getCaptchaToken } = useGetCaptchaToken();
  const loginToken = useAtomStateValue(loginTokenState);
  const setSignInUpStep = useSetAtomState(signInUpStepState);
  const setTwoFactorAuthenticationProvisioningUri = useSetAtomComponentState(
    twoFactorAuthenticationProvisioningUriComponentState,
  );
  const { t } = useLingui();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isNonEmptyString(loginToken)) {
      return navigate(AppPath.SignInUp);
    }

    setIsLoading(true);

    try {
      const { provisioningUri, isTwoFactorAuthenticationReset } =
        await getAuthTokensFromTwoFactorAuthenticationRecoveryCode(
          recoveryCode,
          loginToken,
          await getCaptchaToken(),
        );

      if (isDefined(provisioningUri)) {
        setTwoFactorAuthenticationProvisioningUri(provisioningUri);
        setSignInUpStep(SignInUpStep.TwoFactorAuthenticationProvision);
        return;
      }

      if (!isTwoFactorAuthenticationReset) {
        return;
      }

      enqueueToast({
        status: 'info',
        children: t`Two-factor authentication was reset for this workspace. Set it up again from Settings, Profile.`,
      });
    } catch (error) {
      enqueueToast(
        getTwoFactorAuthenticationErrorToastOptions({
          error,
          fallbackMessage: t`Invalid or expired code.`,
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    setSignInUpStep(SignInUpStep.TwoFactorAuthenticationVerification);
  };

  return (
    <StyledForm onSubmit={handleSubmit}>
      <StyledTwoFactorInstructions>
        <Trans>
          Enter one of your backup codes, or the recovery code a workspace admin
          gave you. A recovery code removes your current authenticator for this
          workspace.
        </Trans>
      </StyledTwoFactorInstructions>
      <StyledInputContainer>
        <SettingsTextInput
          instanceId="sign-in-up-two-factor-authentication-recovery-code"
          autoComplete="one-time-code"
          autoFocus
          value={recoveryCode}
          placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
          onChange={setRecoveryCode}
          fullWidth
        />
      </StyledInputContainer>
      <MainButton
        type="submit"
        fullWidth
        disabled={isLoading || !isNonEmptyString(recoveryCode.trim())}
      >{t`Continue`}</MainButton>
      <StyledActionBackLinkContainer>
        <Button variant="link" onClick={handleBack}>
          <Trans>Back</Trans>
        </Button>
      </StyledActionBackLinkContainer>
    </StyledForm>
  );
};
