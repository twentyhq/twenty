import { currentUserState } from '@/auth/states/currentUserState';
import { twoFactorAuthenticationProvisioningUriComponentState } from '@/auth/states/twoFactorAuthenticationProvisioningUriComponentState';
import { SETTINGS_TWO_FACTOR_AUTHENTICATION_PROVISIONING_INSTANCE_ID } from '@/settings/two-factor-authentication/constants/SettingsTwoFactorAuthenticationProvisioningInstanceId';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { getTwoFactorAuthenticationErrorToastOptions } from '@/auth/utils/getTwoFactorAuthenticationErrorToastOptions';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { useToast } from 'twenty-ui/components/feedback';
import { InitiateOtpProvisioningForAuthenticatedUserDocument } from '~/generated-metadata/graphql';

export const TwoFactorAuthenticationSetupForSettingsEffect = () => {
  const { enqueueToast } = useToast();
  const currentUser = useAtomStateValue(currentUserState);
  const setTwoFactorAuthenticationProvisioningUri = useSetAtomComponentState(
    twoFactorAuthenticationProvisioningUriComponentState,
    SETTINGS_TWO_FACTOR_AUTHENTICATION_PROVISIONING_INSTANCE_ID,
  );

  const { t } = useLingui();

  const [initiateOTPProvisioningForAuthenticatedUser] = useMutation(
    InitiateOtpProvisioningForAuthenticatedUserDocument,
  );

  useEffect(() => {
    if (!isDefined(currentUser)) {
      return;
    }

    const handleTwoFactorAuthenticationProvisioningInitiation = async () => {
      try {
        const initiateOTPProvisioningResult =
          await initiateOTPProvisioningForAuthenticatedUser();

        if (
          !initiateOTPProvisioningResult.data
            ?.initiateOTPProvisioningForAuthenticatedUser.uri
        ) {
          throw new Error(
            doNotTranslate('No URI returned from OTP provisioning'),
          );
        }

        setTwoFactorAuthenticationProvisioningUri(
          initiateOTPProvisioningResult.data
            .initiateOTPProvisioningForAuthenticatedUser.uri,
        );
      } catch (error) {
        enqueueToast(
          getTwoFactorAuthenticationErrorToastOptions({
            error,
            fallbackMessage: t`Two factor authentication provisioning failed.`,
            dedupeKey:
              'two-factor-authentication-provisioning-initiation-failed',
          }),
        );
      }
    };

    handleTwoFactorAuthenticationProvisioningInitiation();
  }, [
    enqueueToast,
    initiateOTPProvisioningForAuthenticatedUser,
    t,
    setTwoFactorAuthenticationProvisioningUri,
    currentUser,
  ]);

  return <></>;
};
