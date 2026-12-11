import { currentUserState } from '@/auth/states/currentUserState';
import { getTwoFactorAuthenticationErrorToastOptions } from '@/auth/utils/getTwoFactorAuthenticationErrorToastOptions';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { useToast } from 'twenty-ui/components/feedback';
import { InitiateOtpProvisioningForAuthenticatedUserDocument } from '~/generated-metadata/graphql';

type TwoFactorAuthenticationSetupForSettingsEffectProps = {
  onProvisioningUriLoaded: (provisioningUri: string) => void;
};

export const TwoFactorAuthenticationSetupForSettingsEffect = ({
  onProvisioningUriLoaded,
}: TwoFactorAuthenticationSetupForSettingsEffectProps) => {
  const { enqueueToast } = useToast();
  const currentUser = useAtomStateValue(currentUserState);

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

        onProvisioningUriLoaded(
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
    onProvisioningUriLoaded,
    currentUser,
  ]);

  return <></>;
};
